import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase, flushDatabase } from './database/db.js';
import { apiRouter } from './routes/api.js';
import { simulator } from './simulation/sensorSimulator.js';

dotenv.config();

function parseAllowedOrigins(): string[] {
  const raw = process.env.ALLOWED_ORIGINS || '';
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const allowedOrigins = parseAllowedOrigins();
const allowAllOrigins = allowedOrigins.length === 0 || allowedOrigins.includes('*');

function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true; // allow curl, health checks, server-to-server requests
  if (allowAllOrigins) return true;

  const normalized = origin.replace(/\/+$/, '');
  return allowedOrigins.some((pattern) => {
    if (pattern === normalized) return true;
    // Support simple wildcard patterns such as https://smartgas-ai-*.vercel.app
    if (pattern.includes('*')) {
      const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      return new RegExp(`^${escaped}$`).test(normalized);
    }
    return false;
  });
}

const corsOriginHandler: cors.CorsOptions['origin'] = (origin, callback) => {
  if (isOriginAllowed(origin)) {
    callback(null, true);
  } else {
    callback(new Error(`CORS blocked for origin: ${origin}`));
  }
};

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);

  // Configure Socket.IO with production CORS
  const io = new SocketIOServer(server, {
    cors: {
      origin: corsOriginHandler,
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true
    }
  });

  // Middlewares
  app.use(
    cors({
      origin: corsOriginHandler,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      credentials: true
    })
  );
  app.use(express.json());

  // Initialize SQLite database schema and seed data
  await initDatabase();

  // Connect Socket.IO to the simulation engine
  simulator.setSocketServer(io);
  simulator.init();

  // Socket.IO event listeners
  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Send current telemetry packet immediately on connect
    socket.emit('telemetry:update', simulator.getTelemetryPacket());

    socket.on('simulation:start', () => simulator.start());
    socket.on('simulation:stop', () => simulator.stop());
    socket.on('simulation:leak', () => simulator.triggerLeak());
    socket.on('simulation:spike', () => simulator.triggerSpike());
    socket.on('simulation:safe', () => simulator.returnToSafe());
    socket.on('simulation:reset', () => simulator.resetSimulation());
    socket.on('simulation:acknowledge', () => simulator.acknowledgeActiveAlert());
    socket.on('simulation:speed', (speed) => simulator.setSpeed(speed));

    // Power control socket events
    socket.on('power:set', (data: { status: 'ON' | 'OFF'; reason?: string }) => {
      simulator.setMainPower(data.status, data.reason || 'User manual power switch');
    });

    // Room-wise fire simulation socket events
    socket.on('room:trigger-fire', (data: { roomId: number }) => {
      simulator.triggerRoomFire(data.roomId);
    });
    socket.on('room:set-temp', (data: { roomId: number; temperature: number }) => {
      simulator.setRoomTemperature(data.roomId, data.temperature);
    });
    socket.on('room:set-flame', (data: { roomId: number; flameStatus: 'DETECTED' | 'NOT DETECTED' }) => {
      simulator.setRoomFlameStatus(data.roomId, data.flameStatus);
    });
    socket.on('room:reset', (data: { roomId: number }) => {
      simulator.resetRoom(data.roomId);
    });
    socket.on('room:reset-all', () => {
      simulator.resetAllRooms();
    });

    // LPG simulation socket events
    socket.on('lpg:start', () => simulator.startLpgSimulation());
    socket.on('lpg:pause', () => simulator.pauseLpgSimulation());
    socket.on('lpg:reset', () => simulator.resetLpgTo100());
    socket.on('lpg:set-level', (data: { percentage: number }) => {
      simulator.setLpgPercentage(data.percentage);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  // Start simulator loop
  simulator.start();

  // Root info route
  app.get('/', (req, res) => {
    res.json({
      status: 'ok',
      service: 'SmartGas AI Backend',
      apiBase: '/api',
      health: '/health',
      time: new Date().toISOString()
    });
  });

  // Mount API routes
  app.use('/api', apiRouter);

  // Health check route
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'SmartGas AI Server', time: new Date().toISOString() });
  });

  const PORT = Number(process.env.PORT) || 5000;
  const HOST = '0.0.0.0';
  const publicUrl = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

  server.listen(PORT, HOST, () => {
    console.log(`
=====================================================
  SMARTGAS AI - VIRTUAL IoT GAS LEAK MONITORING SYSTEM
=====================================================
  Mode: 100% Software-Only Simulation (No Hardware Needed)
  Environment:   ${process.env.NODE_ENV || 'development'}
  Server URL:    ${publicUrl}
  API Base:      ${publicUrl}/api
  Database:      SQLite (${process.env.DB_PATH || 'database/smartgas.db'})
  CORS Origins:  ${allowAllOrigins ? '*' : allowedOrigins.join(', ')}
  Simulator:     ONLINE & BROADCASTING TELEMETRY
=====================================================
    `);
  });

  // Flush SQLite state cleanly before container restart/shutdown
  const shutdown = (signal: string) => {
    console.log(`[Server] Received ${signal}. Flushing SQLite database and closing...`);
    simulator.stop();
    simulator.pauseLpgSimulation();
    flushDatabase();
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('Fatal server boot error:', err);
  process.exit(1);
});
