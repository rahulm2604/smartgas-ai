import { Server as SocketIOServer } from 'socket.io';
import { db } from '../database/db.js';
import { analyzeGasTelemetry, AIAnalysisResult, SensorDataPoint } from '../ai/gasAnalysisEngine.js';

export type SimulationMode = 'normal' | 'leak' | 'spike' | 'recovery';
export type SimulationSpeed = 'slow' | 'normal' | 'fast';

export interface ActuatorState {
  exhaustFan: 'ON' | 'OFF';
  gasShutOff: 'OPEN' | 'CLOSED';
  buzzer: 'ON' | 'OFF';
  emergencyAlert: 'ACTIVE' | 'NORMAL';
  safetyMode: 'ACTIVE' | 'NORMAL';
  mainPower: 'ON' | 'OFF';
  waterSprinklers: 'ON' | 'OFF';
}

export interface RoomState {
  roomId: number;
  roomName: string;
  temperature: number;
  flameDetectionStatus: 'DETECTED' | 'NOT DETECTED';
  fireStatus: 'NORMAL' | 'HIGH TEMPERATURE' | 'FIRE WARNING' | 'FIRE EMERGENCY';
  sprinklerStatus: 'ON' | 'OFF';
  updatedAt?: string;
}

export type LpgStatus = 'NORMAL' | 'MEDIUM' | 'LOW GAS' | 'CRITICAL' | 'EMPTY';

export interface LpgState {
  currentPercentage: number;
  capacityKg: number;
  remainingKg: number;
  estimatedRemainingDays: number;
  dailyConsumptionPct: number;
  weeklyConsumptionPct: number;
  monthlyConsumptionPct: number;
  status: LpgStatus;
  predictedEmptyDate: string;
  isSimulating: boolean;
}

export interface FireEmergencyState {
  isEmergency: boolean;
  affectedRooms: string[];
  activeSprinklerCount: number;
  message: string | null;
}

export interface TelemetryPacket {
  id?: number;
  gasLevel: number;
  risk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'SAFE' | 'WARNING' | 'DANGER';
  isExtremeGas: boolean;
  riskScore: number;
  timestamp: string;
  actuators: ActuatorState;
  simulation: {
    isRunning: boolean;
    mode: SimulationMode;
    speed: SimulationSpeed;
    intervalMs: number;
    totalReadingsGenerated: number;
    cooldownRemaining: number;
  };
  aiAnalysis: AIAnalysisResult;
  recentAlert?: {
    id: number;
    message: string;
    gasLevel: number;
    risk: string;
    timestamp: string;
    status: string;
  } | null;
  rooms: RoomState[];
  fireEmergency: FireEmergencyState;
  lpg: LpgState;
}

export class SensorSimulator {
  private io: SocketIOServer | null = null;
  private timer: NodeJS.Timeout | null = null;
  private isRunning: boolean = true;
  private mode: SimulationMode = 'normal';
  private speed: SimulationSpeed = 'normal';
  private intervalMs: number = 1500;
  private currentGasLevel: number = 210;
  private recentWindow: SensorDataPoint[] = [];
  private totalReadingsGenerated: number = 0;

  // Alert Cooldown
  private lastAlertTimestamp: number = 0;
  private alertCooldownMs: number = 30000;
  private activeAlertId: number | null = null;

  // Actuators
  private actuators: ActuatorState = {
    exhaustFan: 'OFF',
    gasShutOff: 'OPEN',
    buzzer: 'OFF',
    emergencyAlert: 'NORMAL',
    safetyMode: 'NORMAL',
    mainPower: 'ON',
    waterSprinklers: 'OFF'
  };

  // Thresholds
  private warningThreshold: number = 300;
  private dangerThreshold: number = 600;
  private extremeThreshold: number = 900;
  private autoSafetyResponse: boolean = true;

  // Whole-House Connected Rooms
  private rooms: RoomState[] = [];

  // LPG Fuel State
  private lpgPercentage: number = 75.0;
  private lpgCapacityKg: number = 14.2;
  private lpgDailyConsumptionPct: number = 2.5;
  private lpgIsSimulating: boolean = false;
  private lpgSimTimer: NodeJS.Timeout | null = null;
  private lpgSequenceIndex: number = 2; // starts at 75%
  private readonly lpgSequence: number[] = [100, 90, 75, 60, 45, 30, 25, 15, 5];
  private lastRefillNotificationTime: number = 0;
  private refillNotificationCooldownMs: number = 60000;

  constructor() {}

  public init() {
    this.loadSettings();
    this.initializeHistory();
    this.loadRoomsFromDb();
    this.loadLpgFromDb();
  }

  public setSocketServer(io: SocketIOServer) {
    this.io = io;
  }

  public loadSettings() {
    try {
      const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
      for (const row of rows) {
        if (row.key === 'warningThreshold') this.warningThreshold = Number(row.value) || 300;
        if (row.key === 'dangerThreshold') this.dangerThreshold = Number(row.value) || 600;
        if (row.key === 'autoSafetyResponse') this.autoSafetyResponse = row.value === 'true';
        if (row.key === 'simulationSpeed') {
          this.setSpeed(row.value as SimulationSpeed);
        }
      }
    } catch (err) {
      console.error('Error loading simulation settings:', err);
    }
  }

  private initializeHistory() {
    try {
      const rows = db.prepare('SELECT gas_level as gasLevel, timestamp FROM sensor_readings ORDER BY id DESC LIMIT 20').all() as SensorDataPoint[];
      this.recentWindow = rows.reverse();
      if (this.recentWindow.length > 0) {
        this.currentGasLevel = this.recentWindow[this.recentWindow.length - 1].gasLevel;
      }
    } catch (e) {
      this.recentWindow = [];
    }
  }

  // ----------------------------------------------------
  // ROOM-WISE FIRE MONITORING ENGINE
  // ----------------------------------------------------
  public loadRoomsFromDb() {
    try {
      const dbRooms = db.prepare(`
        SELECT 
          room_id as roomId, 
          room_name as roomName, 
          temperature, 
          flame_detection_status as flameDetectionStatus, 
          fire_status as fireStatus, 
          sprinkler_status as sprinklerStatus,
          updated_at as updatedAt
        FROM house_rooms 
        ORDER BY room_id ASC
      `).all() as RoomState[];

      if (dbRooms && dbRooms.length > 0) {
        this.rooms = dbRooms;
      } else {
        this.rooms = [
          { roomId: 1, roomName: 'Living Room', temperature: 28.5, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
          { roomId: 2, roomName: 'Kitchen', temperature: 31.0, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
          { roomId: 3, roomName: 'Bedroom 1', temperature: 26.8, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
          { roomId: 4, roomName: 'Bedroom 2', temperature: 27.2, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
          { roomId: 5, roomName: 'Bathroom', temperature: 25.4, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
          { roomId: 6, roomName: 'Dining Room', temperature: 28.0, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
          { roomId: 7, roomName: 'Store Room', temperature: 26.0, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' }
        ];
      }
      this.evaluateHouseFireState();
    } catch (err) {
      console.error('Error loading house rooms:', err);
    }
  }

  public getRooms(): RoomState[] {
    return this.rooms;
  }

  public addRoom(roomName: string): RoomState {
    const res = db.prepare(`
      INSERT INTO house_rooms (room_name, temperature, flame_detection_status, fire_status, sprinkler_status)
      VALUES (?, 28.0, 'NOT DETECTED', 'NORMAL', 'OFF')
    `).run(roomName);

    const newRoom: RoomState = {
      roomId: Number(res.lastInsertRowid),
      roomName,
      temperature: 28.0,
      flameDetectionStatus: 'NOT DETECTED',
      fireStatus: 'NORMAL',
      sprinklerStatus: 'OFF',
      updatedAt: new Date().toISOString()
    };
    this.rooms.push(newRoom);
    this.broadcastState();
    return newRoom;
  }

  public updateRoomName(roomId: number, roomName: string) {
    const room = this.rooms.find(r => r.roomId === roomId);
    if (room) {
      room.roomName = roomName;
      db.prepare('UPDATE house_rooms SET room_name = ?, updated_at = CURRENT_TIMESTAMP WHERE room_id = ?').run(roomName, roomId);
      this.broadcastState();
    }
    return room;
  }

  public deleteRoom(roomId: number) {
    this.rooms = this.rooms.filter(r => r.roomId !== roomId);
    db.prepare('DELETE FROM house_rooms WHERE room_id = ?').run(roomId);
    this.evaluateHouseFireState();
    this.broadcastState();
  }

  public setRoomTemperature(roomId: number, temperature: number) {
    const room = this.rooms.find(r => r.roomId === roomId);
    if (!room) return;
    room.temperature = temperature;
    this.evaluateRoomConditions(room);
    this.saveRoomToDb(room);
    this.evaluateHouseFireState();
    this.broadcastState();
  }

  public setRoomFlameStatus(roomId: number, flameStatus: 'DETECTED' | 'NOT DETECTED') {
    const room = this.rooms.find(r => r.roomId === roomId);
    if (!room) return;
    room.flameDetectionStatus = flameStatus;
    if (flameStatus === 'DETECTED' && room.temperature < 65) {
      room.temperature = 78.5; // realistic fire temperature
    }
    this.evaluateRoomConditions(room);
    this.saveRoomToDb(room);
    this.evaluateHouseFireState();
    this.broadcastState();
  }

  public triggerRoomFire(roomId: number) {
    const room = this.rooms.find(r => r.roomId === roomId);
    if (!room) return;
    room.flameDetectionStatus = 'DETECTED';
    room.temperature = 82.0;
    room.fireStatus = 'FIRE EMERGENCY';
    room.sprinklerStatus = 'ON'; // ONLY this room's sprinkler activates!
    this.saveRoomToDb(room);

    // Save event in room_fire_events and fire_events
    try {
      db.prepare(`
        INSERT INTO room_fire_events (room_id, room_name, detection_time, temperature, flame_status, sprinkler_activation_time, event_status)
        VALUES (?, ?, CURRENT_TIMESTAMP, ?, 'DETECTED', CURRENT_TIMESTAMP, 'ACTIVE')
      `).run(room.roomId, room.roomName, room.temperature);

      db.prepare(`
        INSERT INTO fire_events (room_name, temperature, flame_detected, sprinkler_status, description)
        VALUES (?, ?, 1, 'ON', 'Fire outbreak triggered in room')
      `).run(room.roomName, room.temperature);

      db.prepare(`
        INSERT INTO emergency_events (category, severity, details, affected_room, power_cut, sprinklers_engaged)
        VALUES ('FIRE_EMERGENCY', 'CRITICAL', ?, ?, 1, ?)
      `).run(`Fire detected in ${room.roomName}! Only ${room.roomName} sprinkler activated. Power isolated.`, room.roomName, room.roomName);
    } catch (e) {
      console.error('Error logging room fire event:', e);
    }

    this.evaluateHouseFireState();
    this.broadcastState();
  }

  public resetRoom(roomId: number) {
    const room = this.rooms.find(r => r.roomId === roomId);
    if (!room) return;
    room.temperature = 28.0;
    room.flameDetectionStatus = 'NOT DETECTED';
    room.fireStatus = 'NORMAL';
    room.sprinklerStatus = 'OFF';
    this.saveRoomToDb(room);

    try {
      db.prepare(`
        UPDATE room_fire_events 
        SET resolution_time = CURRENT_TIMESTAMP, event_status = 'RESOLVED' 
        WHERE room_id = ? AND event_status = 'ACTIVE'
      `).run(roomId);
    } catch (e) {}

    this.evaluateHouseFireState();
    this.broadcastState();
  }

  public resetAllRooms() {
    for (const room of this.rooms) {
      room.temperature = 28.0;
      room.flameDetectionStatus = 'NOT DETECTED';
      room.fireStatus = 'NORMAL';
      room.sprinklerStatus = 'OFF';
      this.saveRoomToDb(room);
    }

    try {
      db.prepare(`
        UPDATE room_fire_events 
        SET resolution_time = CURRENT_TIMESTAMP, event_status = 'RESOLVED' 
        WHERE event_status = 'ACTIVE'
      `).run();
    } catch (e) {}

    this.evaluateHouseFireState();
    this.broadcastState();
  }

  private evaluateRoomConditions(room: RoomState) {
    const isFlame = room.flameDetectionStatus === 'DETECTED';
    const temp = room.temperature;

    if (isFlame) {
      room.fireStatus = 'FIRE EMERGENCY';
      room.sprinklerStatus = 'ON';
    } else if (temp > 60) {
      room.fireStatus = 'FIRE WARNING';
      room.sprinklerStatus = 'ON';
    } else if (temp >= 40) {
      room.fireStatus = 'HIGH TEMPERATURE';
      room.sprinklerStatus = 'OFF';
    } else {
      room.fireStatus = 'NORMAL';
      room.sprinklerStatus = 'OFF';
    }
  }

  private saveRoomToDb(room: RoomState) {
    try {
      db.prepare(`
        UPDATE house_rooms 
        SET temperature = ?, flame_detection_status = ?, fire_status = ?, sprinkler_status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE room_id = ?
      `).run(room.temperature, room.flameDetectionStatus, room.fireStatus, room.sprinklerStatus, room.roomId);
    } catch (err) {
      console.error('Error saving room to DB:', err);
    }
  }

  private evaluateHouseFireState() {
    const activeRooms = this.rooms.filter(r => r.sprinklerStatus === 'ON' || r.fireStatus === 'FIRE EMERGENCY' || r.fireStatus === 'FIRE WARNING');
    const hasAnyFire = activeRooms.length > 0;

    // Global sprinkler indicator is ON if any room sprinkler is ON
    this.actuators.waterSprinklers = hasAnyFire ? 'ON' : 'OFF';

    if (hasAnyFire) {
      // Whole-house emergency response:
      // Turn OFF simulated main electrical power
      this.actuators.mainPower = 'OFF';
      this.actuators.safetyMode = 'ACTIVE';
      this.actuators.buzzer = 'ON';
      this.actuators.emergencyAlert = 'ACTIVE';

      // Log power cut if not already off
      this.logElectricalEvent('ROOM_FIRE_OUTBREAK', 'OFF', `Automatic power isolation triggered due to fire in: ${activeRooms.map(r => r.roomName).join(', ')}`, undefined, activeRooms.map(r => r.roomName).join(', '));
    } else {
      // If no fire and gas is not danger, silence fire buzzer
      if (this.currentGasLevel < this.dangerThreshold) {
        this.actuators.emergencyAlert = 'NORMAL';
        this.actuators.safetyMode = 'NORMAL';
        this.actuators.buzzer = 'OFF';
      }
    }
  }

  public getFireEmergencyState(): FireEmergencyState {
    const affected = this.rooms
      .filter(r => r.fireStatus === 'FIRE EMERGENCY' || r.fireStatus === 'FIRE WARNING')
      .map(r => r.roomName);

    const activeSprinklerCount = this.rooms.filter(r => r.sprinklerStatus === 'ON').length;

    return {
      isEmergency: affected.length > 0,
      affectedRooms: affected,
      activeSprinklerCount,
      message: affected.length > 0 ? `FIRE DETECTED IN: ${affected.join(', ').toUpperCase()}` : null
    };
  }

  // ----------------------------------------------------
  // ELECTRICAL SAFETY CONTROL
  // ----------------------------------------------------
  public setMainPower(status: 'ON' | 'OFF', triggerReason: string, ppm?: number, room?: string) {
    this.actuators.mainPower = status;
    if (status === 'OFF') {
      this.actuators.safetyMode = 'ACTIVE';
    }
    this.logElectricalEvent(
      status === 'OFF' ? 'POWER_CUT_OFF' : 'POWER_RESTORED',
      status,
      triggerReason,
      ppm || this.currentGasLevel,
      room
    );
    this.broadcastState();
  }

  private logElectricalEvent(eventType: string, powerStatus: string, triggerReason: string, ppm?: number, room?: string) {
    try {
      db.prepare(`
        INSERT INTO electrical_safety_events (event_type, power_status, trigger_reason, ppm_level, room_name, timestamp)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).run(eventType, powerStatus, triggerReason, ppm || this.currentGasLevel, room || 'Main Breaker Panel');
    } catch (e) {
      console.error('Failed to log electrical safety event:', e);
    }
  }

  // ----------------------------------------------------
  // LPG CYLINDER FUEL MONITORING & PREDICTION ENGINE
  // ----------------------------------------------------
  private loadLpgFromDb() {
    try {
      const row = db.prepare('SELECT current_percentage, capacity_kg, daily_consumption_pct FROM lpg_cylinders ORDER BY id ASC LIMIT 1').get() as any;
      if (row) {
        this.lpgPercentage = Number(row.current_percentage) || 75.0;
        this.lpgCapacityKg = Number(row.capacity_kg) || 14.2;
        this.lpgDailyConsumptionPct = Number(row.daily_consumption_pct) || 2.5;
      }
    } catch (e) {}
  }

  public getLpgState(): LpgState {
    const pct = this.lpgPercentage;
    let status: LpgStatus = 'NORMAL';
    if (pct <= 0) status = 'EMPTY';
    else if (pct <= 10) status = 'CRITICAL';
    else if (pct <= 25) status = 'LOW GAS';
    else if (pct <= 50) status = 'MEDIUM';
    else status = 'NORMAL';

    const remainingKg = Number(((pct / 100) * this.lpgCapacityKg).toFixed(2));
    const estimatedRemainingDays = Math.max(0, Math.round(pct / (this.lpgDailyConsumptionPct || 2.5)));
    const predictedEmptyDate = new Date(Date.now() + estimatedRemainingDays * 24 * 3600 * 1000).toISOString();

    return {
      currentPercentage: pct,
      capacityKg: this.lpgCapacityKg,
      remainingKg,
      estimatedRemainingDays,
      dailyConsumptionPct: this.lpgDailyConsumptionPct,
      weeklyConsumptionPct: Number((this.lpgDailyConsumptionPct * 7).toFixed(1)),
      monthlyConsumptionPct: Number((this.lpgDailyConsumptionPct * 30).toFixed(1)),
      status,
      predictedEmptyDate,
      isSimulating: this.lpgIsSimulating
    };
  }

  public setLpgPercentage(percentage: number) {
    this.lpgPercentage = Math.max(0, Math.min(100, Math.round(percentage * 10) / 10));
    this.checkRefillNotification();
    this.persistLpg();
    this.broadcastState();
  }

  public startLpgSimulation() {
    if (this.lpgSimTimer) clearInterval(this.lpgSimTimer);
    this.lpgIsSimulating = true;

    // Find closest index in sequence
    let currentIdx = this.lpgSequence.findIndex(v => v <= this.lpgPercentage);
    if (currentIdx === -1) currentIdx = 0;
    this.lpgSequenceIndex = currentIdx;

    this.lpgSimTimer = setInterval(() => {
      this.lpgSequenceIndex++;
      if (this.lpgSequenceIndex >= this.lpgSequence.length) {
        this.lpgPercentage = 5;
        this.pauseLpgSimulation();
      } else {
        this.lpgPercentage = this.lpgSequence[this.lpgSequenceIndex];
      }
      this.checkRefillNotification();
      this.persistLpg();
      this.broadcastState();
    }, 4000);

    this.broadcastState();
  }

  public pauseLpgSimulation() {
    if (this.lpgSimTimer) {
      clearInterval(this.lpgSimTimer);
      this.lpgSimTimer = null;
    }
    this.lpgIsSimulating = false;
    this.broadcastState();
  }

  public resetLpgTo100() {
    this.pauseLpgSimulation();
    this.lpgPercentage = 100;
    this.lpgSequenceIndex = 0;
    this.persistLpg();
    this.broadcastState();
  }

  private checkRefillNotification() {
    const now = Date.now();
    if (now - this.lastRefillNotificationTime < this.refillNotificationCooldownMs) return;

    if (this.lpgPercentage <= 10) {
      this.lastRefillNotificationTime = now;
      const msg = 'CRITICAL LPG LEVEL! Please arrange a refill immediately.';
      try {
        db.prepare(`
          INSERT INTO refill_notifications (cylinder_id, notification_type, message, percentage)
          VALUES (1, 'CRITICAL_LEVEL_10', ?, ?)
        `).run(msg, this.lpgPercentage);
      } catch (e) {}
    } else if (this.lpgPercentage <= 25) {
      this.lastRefillNotificationTime = now;
      const msg = `LOW LPG LEVEL DETECTED! Your cylinder has only ${this.lpgPercentage}% gas remaining. Estimated remaining days: 5–7 days. Recommended Action: Book your LPG refill now.`;
      try {
        db.prepare(`
          INSERT INTO refill_notifications (cylinder_id, notification_type, message, percentage)
          VALUES (1, 'LOW_LEVEL_25', ?, ?)
        `).run(msg, this.lpgPercentage);
      } catch (e) {}
    }
  }

  private persistLpg() {
    try {
      const remainingKg = Number(((this.lpgPercentage / 100) * this.lpgCapacityKg).toFixed(2));
      const estDays = Math.max(0, Math.round(this.lpgPercentage / 2.5));

      db.prepare(`
        UPDATE lpg_cylinders 
        SET current_percentage = ?, estimated_remaining_days = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE id = 1
      `).run(this.lpgPercentage, estDays);

      db.prepare(`
        INSERT INTO fuel_consumption (cylinder_id, percentage, gas_weight_kg)
        VALUES (1, ?, ?)
      `).run(this.lpgPercentage, remainingKg);
    } catch (e) {
      console.error('Failed to persist LPG state:', e);
    }
  }

  // ----------------------------------------------------
  // SIMULATOR CONTROLS & GAS LOOP
  // ----------------------------------------------------
  public start() {
    if (this.timer) clearInterval(this.timer);
    this.isRunning = true;
    this.timer = setInterval(() => this.tick(), this.intervalMs);
    this.logEvent('SIMULATION_STARTED', `Simulation resumed at ${this.speed} speed`);
    this.broadcastState();
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.isRunning = false;
    this.logEvent('SIMULATION_PAUSED', 'Simulation paused by user');
    this.broadcastState();
  }

  public setSpeed(speed: SimulationSpeed) {
    this.speed = speed;
    if (speed === 'slow') this.intervalMs = 3000;
    else if (speed === 'fast') this.intervalMs = 600;
    else this.intervalMs = 1500;

    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('simulationSpeed', speed);

    if (this.isRunning) {
      this.start();
    }
  }

  public triggerLeak() {
    this.mode = 'leak';
    this.logEvent('LEAK_TRIGGERED', 'Simulated gas leakage event initiated');
    if (!this.isRunning) this.start();
    this.tick();
  }

  public triggerSpike() {
    this.mode = 'spike';
    this.currentGasLevel = Math.round(750 + Math.random() * 150);
    this.logEvent('SPIKE_TRIGGERED', `Sudden gas surge to ${this.currentGasLevel} ppm`);
    if (!this.isRunning) this.start();
    this.tick();
  }

  public returnToSafe() {
    this.mode = 'recovery';
    this.logEvent('RECOVERY_INITIATED', 'Emergency ventilation active; returning to safe levels');
    if (!this.isRunning) this.start();
    this.tick();
  }

  public resetSimulation() {
    this.mode = 'normal';
    this.currentGasLevel = 195;
    this.actuators = {
      exhaustFan: 'OFF',
      gasShutOff: 'OPEN',
      buzzer: 'OFF',
      emergencyAlert: 'NORMAL',
      safetyMode: 'NORMAL',
      mainPower: 'ON',
      waterSprinklers: 'OFF'
    };
    this.lastAlertTimestamp = 0;
    this.activeAlertId = null;
    this.logEvent('SIMULATION_RESET', 'Simulation reset to baseline normal conditions');
    this.tick();
  }

  public acknowledgeActiveAlert() {
    if (this.activeAlertId) {
      try {
        db.prepare(`
          UPDATE alerts 
          SET status = 'Acknowledged', acknowledged_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `).run(this.activeAlertId);
      } catch (err) {
        console.error('Error acknowledging alert:', err);
      }
      this.activeAlertId = null;
    }
    this.actuators.buzzer = 'OFF';
    this.actuators.emergencyAlert = 'NORMAL';
    this.broadcastState();
  }

  private tick() {
    this.updateGasLevel();
    const nowIso = new Date().toISOString();

    // Determine status & risk
    let status: 'SAFE' | 'WARNING' | 'DANGER' = 'SAFE';
    if (this.currentGasLevel >= this.dangerThreshold) {
      status = 'DANGER';
    } else if (this.currentGasLevel >= this.warningThreshold) {
      status = 'WARNING';
    }

    const isExtreme = this.currentGasLevel >= this.extremeThreshold;

    // Add to recent sliding window
    this.recentWindow.push({ gasLevel: this.currentGasLevel, timestamp: nowIso });
    if (this.recentWindow.length > 30) {
      this.recentWindow.shift();
    }

    // Run local AI analysis
    const aiAnalysis = analyzeGasTelemetry(this.recentWindow, this.warningThreshold, this.dangerThreshold);

    // Map AI risk level
    const risk = isExtreme || aiAnalysis.riskLevel === 'CRITICAL' ? 'CRITICAL' 
      : aiAnalysis.riskLevel === 'HIGH RISK' ? 'HIGH' 
      : aiAnalysis.riskLevel === 'MEDIUM RISK' ? 'MEDIUM' 
      : 'LOW';

    // Automatic Safety Response Simulation
    if (this.autoSafetyResponse) {
      if (status === 'DANGER') {
        this.actuators.exhaustFan = 'ON';
        this.actuators.gasShutOff = 'CLOSED';
        this.actuators.buzzer = 'ON';
        this.actuators.emergencyAlert = 'ACTIVE';
        this.actuators.safetyMode = 'ACTIVE';
      } else if (status === 'WARNING') {
        this.actuators.exhaustFan = 'ON';
        this.actuators.buzzer = 'OFF';
        this.actuators.emergencyAlert = 'NORMAL';
        this.actuators.safetyMode = 'NORMAL';
      } else {
        this.actuators.exhaustFan = 'OFF';
        this.actuators.gasShutOff = 'OPEN';
        this.actuators.buzzer = 'OFF';
        this.actuators.emergencyAlert = 'NORMAL';
        this.actuators.safetyMode = 'NORMAL';
      }
    }

    // Persist reading in SQLite
    try {
      db.prepare(`
        INSERT INTO sensor_readings (gas_level, risk, status, timestamp)
        VALUES (?, ?, ?, ?)
      `).run(this.currentGasLevel, risk, status, nowIso);
      this.totalReadingsGenerated++;

      // Check Alert Trigger with Cooldown
      const nowMs = Date.now();
      const timeSinceLastAlert = nowMs - this.lastAlertTimestamp;

      if (status === 'DANGER' && timeSinceLastAlert >= this.alertCooldownMs) {
        this.lastAlertTimestamp = nowMs;
        const alertType = isExtreme ? 'Extreme Gas Leakage Detected' : (this.mode === 'spike' ? 'Sudden Gas Spike' : 'Gas Leak Detected');
        const actionTaken = isExtreme 
          ? 'Exhaust Fan ON, Gas Shut-Off CLOSED, Buzzer ON, Power Cutoff Prompt'
          : 'Exhaust Fan ON, Gas Shut-Off CLOSED, Buzzer ON';

        const alertRes = db.prepare(`
          INSERT INTO alerts (timestamp, gas_level, risk, alert_type, action_taken, status)
          VALUES (?, ?, ?, ?, ?, 'Active')
        `).run(nowIso, this.currentGasLevel, isExtreme ? 'CRITICAL' : 'HIGH', alertType, actionTaken);

        this.activeAlertId = Number(alertRes.lastInsertRowid);
        this.logEvent('ALERT_GENERATED', `Emergency alert #${this.activeAlertId} logged: ${this.currentGasLevel} ppm`);

        // If extreme, log emergency event
        if (isExtreme) {
          db.prepare(`
            INSERT INTO emergency_events (category, severity, details, gas_ppm, power_cut)
            VALUES ('GAS_EMERGENCY', 'CRITICAL', 'Gas concentration exceeded 900 PPM. Extreme safety protocol initiated.', ?, 1)
          `).run(this.currentGasLevel);
        }
      }
    } catch (err) {
      console.error('Error saving reading to DB:', err);
    }

    this.broadcastState(aiAnalysis);
  }

  private updateGasLevel() {
    switch (this.mode) {
      case 'normal': {
        const step = (Math.random() - 0.48) * 16;
        let next = this.currentGasLevel + step;
        if (next < 120) next = 120 + Math.random() * 20;
        if (next > 290) next = 290 - Math.random() * 20;
        this.currentGasLevel = Math.round(next);
        break;
      }

      case 'leak': {
        // Escalate toward and past 900+ ppm: 250 -> 350 -> 480 -> 620 -> 750 -> 900+
        const increment = 40 + Math.random() * 50;
        this.currentGasLevel = Math.round(this.currentGasLevel + increment);
        if (this.currentGasLevel >= 960) {
          this.currentGasLevel = Math.round(920 + (Math.random() * 60));
        }
        break;
      }

      case 'spike': {
        const jitter = (Math.random() - 0.5) * 25;
        this.currentGasLevel = Math.round(Math.max(680, this.currentGasLevel + jitter));
        break;
      }

      case 'recovery': {
        const decrease = 55 + Math.random() * 35;
        this.currentGasLevel = Math.round(this.currentGasLevel - decrease);
        if (this.currentGasLevel <= 190) {
          this.currentGasLevel = Math.round(180 + Math.random() * 20);
          this.mode = 'normal';
          this.logEvent('RECOVERY_COMPLETE', 'Safe levels restored. Resuming normal monitoring.');
        }
        break;
      }
    }
  }

  private logEvent(eventType: string, details: string) {
    try {
      db.prepare(`
        INSERT INTO simulation_events (event_type, details, timestamp)
        VALUES (?, ?, CURRENT_TIMESTAMP)
      `).run(eventType, details);
    } catch (e) {
      console.error('Failed to log simulation event:', e);
    }
  }

  public getTelemetryPacket(ai?: AIAnalysisResult): TelemetryPacket {
    const aiAnalysis = ai || analyzeGasTelemetry(this.recentWindow, this.warningThreshold, this.dangerThreshold);
    const status = this.currentGasLevel >= this.dangerThreshold ? 'DANGER' 
      : this.currentGasLevel >= this.warningThreshold ? 'WARNING' 
      : 'SAFE';

    const isExtremeGas = this.currentGasLevel >= this.extremeThreshold;

    const risk = isExtremeGas || aiAnalysis.riskLevel === 'CRITICAL' ? 'CRITICAL' 
      : aiAnalysis.riskLevel === 'HIGH RISK' ? 'HIGH' 
      : aiAnalysis.riskLevel === 'MEDIUM RISK' ? 'MEDIUM' 
      : 'LOW';

    const cooldownRemaining = Math.max(0, Math.ceil((this.alertCooldownMs - (Date.now() - this.lastAlertTimestamp)) / 1000));

    let recentAlert = null;
    try {
      const row = db.prepare('SELECT id, timestamp, gas_level as gasLevel, risk, alert_type as alertType, status FROM alerts ORDER BY id DESC LIMIT 1').get() as any;
      if (row) {
        recentAlert = {
          id: row.id,
          message: `${row.alertType} at ${Math.round(row.gasLevel)} ppm`,
          gasLevel: row.gasLevel,
          risk: row.risk,
          timestamp: row.timestamp,
          status: row.status
        };
      }
    } catch (e) {}

    return {
      gasLevel: this.currentGasLevel,
      risk,
      status,
      isExtremeGas,
      riskScore: aiAnalysis.safetyScore,
      timestamp: new Date().toISOString(),
      actuators: { ...this.actuators },
      simulation: {
        isRunning: this.isRunning,
        mode: this.mode,
        speed: this.speed,
        intervalMs: this.intervalMs,
        totalReadingsGenerated: this.totalReadingsGenerated,
        cooldownRemaining
      },
      aiAnalysis,
      recentAlert,
      rooms: [...this.rooms],
      fireEmergency: this.getFireEmergencyState(),
      lpg: this.getLpgState()
    };
  }

  public broadcastState(ai?: AIAnalysisResult) {
    if (!this.io) return;
    const packet = this.getTelemetryPacket(ai);
    this.io.emit('telemetry:update', packet);
  }
}

export const simulator = new SensorSimulator();