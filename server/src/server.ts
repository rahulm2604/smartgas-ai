import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './database/db.js';
import { apiRouter } from './routes/api.js';
import { simulator } from './simulation/sensorSimulator.js';

dotenv.config();

async function bootstrap() {
  const app = express();
  const server = http.createServer(app);

  // Configure Socket.IO
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE']
    }
  });

  // Middlewares
  app.use(cors());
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

  // Mount API routes
  app.use('/api', apiRouter);

  // Health check route
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'SmartGas AI Server', time: new Date().toISOString() });
  });

  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => {
    console.log(`
=====================================================
  SMARTGAS AI - VIRTUAL IoT GAS LEAK MONITORING SYSTEM
=====================================================
  Mode: 100% Software-Only Simulation (No Hardware Needed)
  Server URL:    http://localhost:${PORT}
  API Base:      http://localhost:${PORT}/api
  Database:      SQLite (database/smartgas.db)
  Simulator:     ONLINE & BROADCASTING TELEMETRY
=====================================================
    `);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal server boot error:', err);
  process.exit(1);
});
