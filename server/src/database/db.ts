import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database path: uses DB_PATH env var (e.g. Render persistent disk /var/data/smartgas.db)
// or defaults to workspace root /database/smartgas.db for local development.
const defaultDbPath = path.resolve(__dirname, '../../../database/smartgas.db');
const dbPath = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : defaultDbPath;
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let rawDb: SqlJsDatabase;
let saveDebounceTimer: NodeJS.Timeout | null = null;

export function flushDatabase() {
  if (saveDebounceTimer) {
    clearTimeout(saveDebounceTimer);
    saveDebounceTimer = null;
  }
  if (!rawDb) return;
  try {
    const data = rawDb.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  } catch (err) {
    console.error('Error saving SQLite database to disk:', err);
  }
}

function scheduleSave() {
  if (saveDebounceTimer) clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => {
    flushDatabase();
  }, 1000);
}

export const db = {
  exec(sql: string) {
    rawDb.run(sql);
    scheduleSave();
  },
  prepare(sql: string) {
    return {
      get(...params: any[]) {
        const stmt = rawDb.prepare(sql);
        try {
          if (params.length > 0) stmt.bind(params);
          if (stmt.step()) {
            return stmt.getAsObject();
          }
          return undefined;
        } finally {
          stmt.free();
        }
      },
      all(...params: any[]) {
        const stmt = rawDb.prepare(sql);
        const results: any[] = [];
        try {
          if (params.length > 0) stmt.bind(params);
          while (stmt.step()) {
            results.push(stmt.getAsObject());
          }
          return results;
        } finally {
          stmt.free();
        }
      },
      run(...params: any[]) {
        rawDb.run(sql, params);
        scheduleSave();
        // Return lastInsertRowid
        const lastIdRes = rawDb.exec('SELECT last_insert_rowid() as id');
        const lastInsertRowid = (lastIdRes.length > 0 && lastIdRes[0].values.length > 0)
          ? lastIdRes[0].values[0][0]
          : 0;
        return { lastInsertRowid };
      }
    };
  },
  transaction(fn: () => void) {
    return () => {
      rawDb.run('BEGIN TRANSACTION');
      try {
        fn();
        rawDb.run('COMMIT');
        scheduleSave();
      } catch (err) {
        rawDb.run('ROLLBACK');
        throw err;
      }
    };
  }
};

export async function initDatabase() {
  const SQL = await initSqlJs();

  if (fs.existsSync(dbPath)) {
    try {
      const fileBuffer = fs.readFileSync(dbPath);
      rawDb = new SQL.Database(fileBuffer);
      console.log(`[Database] Loaded existing database from ${dbPath}`);
    } catch (e) {
      console.warn('[Database] Could not read existing DB file; creating new database instance.');
      rawDb = new SQL.Database();
    }
  } else {
    rawDb = new SQL.Database();
    console.log(`[Database] Initialized new database at ${dbPath}`);
  }

  // Schema creation
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sensor_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gas_level REAL NOT NULL,
      risk TEXT NOT NULL,
      status TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      gas_level REAL NOT NULL,
      risk TEXT NOT NULL,
      alert_type TEXT NOT NULL,
      action_taken TEXT NOT NULL,
      status TEXT NOT NULL,
      acknowledged_at DATETIME
    );

    CREATE TABLE IF NOT EXISTS simulation_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      details TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS house_rooms (
      room_id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_name TEXT NOT NULL,
      temperature REAL DEFAULT 28.0,
      flame_detection_status TEXT DEFAULT 'NOT DETECTED',
      fire_status TEXT DEFAULT 'NORMAL',
      sprinkler_status TEXT DEFAULT 'OFF',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS room_fire_events (
      event_id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER,
      room_name TEXT NOT NULL,
      detection_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      temperature REAL,
      flame_status TEXT,
      sprinkler_activation_time DATETIME,
      resolution_time DATETIME,
      event_status TEXT DEFAULT 'RESOLVED'
    );

    CREATE TABLE IF NOT EXISTS fire_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_name TEXT,
      temperature REAL,
      flame_detected INTEGER DEFAULT 0,
      sprinkler_status TEXT DEFAULT 'OFF',
      description TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lpg_cylinders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cylinder_code TEXT DEFAULT 'CYL-01',
      capacity_kg REAL DEFAULT 14.2,
      current_percentage REAL DEFAULT 85.0,
      status TEXT DEFAULT 'NORMAL',
      estimated_remaining_days INTEGER DEFAULT 34,
      daily_consumption_pct REAL DEFAULT 2.5,
      weekly_consumption_pct REAL DEFAULT 17.5,
      monthly_consumption_pct REAL DEFAULT 75.0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS fuel_consumption (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cylinder_id INTEGER DEFAULT 1,
      percentage REAL NOT NULL,
      gas_weight_kg REAL NOT NULL,
      recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS refill_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cylinder_id INTEGER DEFAULT 1,
      notification_type TEXT NOT NULL,
      message TEXT NOT NULL,
      percentage REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      acknowledged INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS lpg_bookings (
      booking_id TEXT PRIMARY KEY,
      agency_name TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      mobile_number TEXT NOT NULL,
      consumer_number TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      booking_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      cylinder_status TEXT DEFAULT 'Booking Confirmed',
      payment_status TEXT DEFAULT 'Pending',
      delivery_status TEXT DEFAULT 'In Transit',
      booking_type TEXT DEFAULT 'DEMO'
    );

    CREATE TABLE IF NOT EXISTS electrical_safety_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      power_status TEXT NOT NULL,
      trigger_reason TEXT NOT NULL,
      ppm_level REAL,
      room_name TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS emergency_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      details TEXT NOT NULL,
      affected_room TEXT,
      gas_ppm REAL,
      power_cut INTEGER DEFAULT 1,
      sprinklers_engaged TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME
    );
  `);

  // Seed default admin user
  const checkUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@smartgas.com');
  if (!checkUser) {
    db.prepare(`
      INSERT INTO users (email, password, name, role)
      VALUES (?, ?, ?, ?)
    `).run('admin@smartgas.com', 'admin123', 'System Administrator', 'Safety Officer');
  }

  // Seed default settings
  const defaultSettings = [
    { key: 'warningThreshold', value: '300' },
    { key: 'dangerThreshold', value: '600' },
    { key: 'simulationSpeed', value: 'normal' },
    { key: 'autoSafetyResponse', value: 'true' },
    { key: 'soundEnabled', value: 'true' },
    { key: 'notificationsEnabled', value: 'true' },
    { key: 'darkMode', value: 'true' }
  ];

  for (const s of defaultSettings) {
    const existing = db.prepare('SELECT key FROM settings WHERE key = ?').get(s.key);
    if (!existing) {
      db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(s.key, s.value);
    }
  }

  // Seed initial realistic sensor readings if empty
  const readingCountRow = db.prepare('SELECT COUNT(*) as count FROM sensor_readings').get() as any;
  const count = readingCountRow ? readingCountRow.count : 0;
  if (count === 0) {
    console.log('[Database] Seeding 24-hour historical sensor telemetry...');
    const now = Date.now();
    const insertReading = db.prepare(`
      INSERT INTO sensor_readings (gas_level, risk, status, timestamp)
      VALUES (?, ?, ?, ?)
    `);

    // 120 points over the last 24 hours
    for (let i = 120; i >= 1; i--) {
      const timestamp = new Date(now - i * 12 * 60 * 1000).toISOString();
      const noise = (Math.sin(i / 5) * 40) + (Math.random() * 25);
      const gasLevel = Math.round(180 + noise);
      const status = gasLevel >= 600 ? 'DANGER' : (gasLevel >= 300 ? 'WARNING' : 'SAFE');
      const risk = gasLevel >= 600 ? 'CRITICAL' : (gasLevel >= 450 ? 'HIGH' : (gasLevel >= 300 ? 'MEDIUM' : 'LOW'));
      insertReading.run(gasLevel, risk, status, timestamp);
    }

    const insertAlert = db.prepare(`
      INSERT INTO alerts (timestamp, gas_level, risk, alert_type, action_taken, status, acknowledged_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertAlert.run(
      new Date(now - 18 * 3600 * 1000).toISOString(),
      480,
      'MEDIUM',
      'Gas Threshold Warning',
      'Ventilation Monitored',
      'Resolved',
      new Date(now - 17.8 * 3600 * 1000).toISOString()
    );

    insertAlert.run(
      new Date(now - 8 * 3600 * 1000).toISOString(),
      720,
      'HIGH',
      'Gas Leak Detected',
      'Exhaust Fan ON, Valve CLOSED',
      'Resolved',
      new Date(now - 7.9 * 3600 * 1000).toISOString()
    );
  }

  // Seed default 7 house rooms if empty
  const roomCountRow = db.prepare('SELECT COUNT(*) as count FROM house_rooms').get() as any;
  const roomCount = roomCountRow ? roomCountRow.count : 0;
  if (roomCount === 0) {
    console.log('[Database] Seeding 7 default house rooms...');
    const defaultRooms = [
      { name: 'Living Room', temp: 28.5 },
      { name: 'Kitchen', temp: 31.0 },
      { name: 'Bedroom 1', temp: 26.8 },
      { name: 'Bedroom 2', temp: 27.2 },
      { name: 'Bathroom', temp: 25.4 },
      { name: 'Dining Room', temp: 28.0 },
      { name: 'Store Room', temp: 26.0 }
    ];

    const insertRoom = db.prepare(`
      INSERT INTO house_rooms (room_name, temperature, flame_detection_status, fire_status, sprinkler_status)
      VALUES (?, ?, 'NOT DETECTED', 'NORMAL', 'OFF')
    `);

    for (const r of defaultRooms) {
      insertRoom.run(r.name, r.temp);
    }
  }

  // Seed default LPG cylinder if empty
  const cylCountRow = db.prepare('SELECT COUNT(*) as count FROM lpg_cylinders').get() as any;
  const cylCount = cylCountRow ? cylCountRow.count : 0;
  if (cylCount === 0) {
    console.log('[Database] Seeding default LPG cylinder & baseline consumption...');
    db.prepare(`
      INSERT INTO lpg_cylinders (cylinder_code, capacity_kg, current_percentage, status, estimated_remaining_days, daily_consumption_pct, weekly_consumption_pct, monthly_consumption_pct)
      VALUES ('CYL-01', 14.2, 75.0, 'NORMAL', 30, 2.5, 17.5, 75.0)
    `).run();

    // Seed 7 days consumption history
    const insertCons = db.prepare(`
      INSERT INTO fuel_consumption (cylinder_id, percentage, gas_weight_kg, recorded_at)
      VALUES (1, ?, ?, ?)
    `);

    const now = Date.now();
    const sequence = [95, 92, 88, 85, 81, 78, 75];
    sequence.forEach((pct, idx) => {
      const recTime = new Date(now - (6 - idx) * 24 * 3600 * 1000).toISOString();
      const weight = Number(((pct / 100) * 14.2).toFixed(2));
      insertCons.run(pct, weight, recTime);
    });
  }

  // Seed default demo LPG bookings if empty
  const bookCountRow = db.prepare('SELECT COUNT(*) as count FROM lpg_bookings').get() as any;
  const bookCount = bookCountRow ? bookCountRow.count : 0;
  if (bookCount === 0) {
    console.log('[Database] Seeding demo LPG booking records...');
    const insertBooking = db.prepare(`
      INSERT INTO lpg_bookings (booking_id, agency_name, customer_name, mobile_number, consumer_number, delivery_address, booking_date, cylinder_status, payment_status, delivery_status, booking_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = Date.now();
    insertBooking.run(
      'IND-984210',
      'Indane – Indian Oil',
      'Rahul Sharma',
      '+91 98765 43210',
      'IND-7845129',
      'Flat 402, Green Valley Apts, Sector 14',
      new Date(now - 14 * 24 * 3600 * 1000).toISOString(),
      'Delivered',
      'Paid Online',
      'Delivered',
      'DEMO'
    );

    insertBooking.run(
      'BPCL-341920',
      'Bharatgas – BPCL',
      'Rahul Sharma',
      '+91 98765 43210',
      'BPCL-908231',
      'Flat 402, Green Valley Apts, Sector 14',
      new Date(now - 3 * 24 * 3600 * 1000).toISOString(),
      'In Transit',
      'Pending',
      'Out for Delivery',
      'DEMO'
    );
  }

  // Seed sample electrical safety & emergency events if empty
  const elecCountRow = db.prepare('SELECT COUNT(*) as count FROM electrical_safety_events').get() as any;
  const elecCount = elecCountRow ? elecCountRow.count : 0;
  if (elecCount === 0) {
    db.prepare(`
      INSERT INTO electrical_safety_events (event_type, power_status, trigger_reason, ppm_level, room_name, timestamp)
      VALUES ('SYSTEM_INIT', 'ON', 'System started nominal baseline', 195, 'All Rooms', CURRENT_TIMESTAMP)
    `).run();
  }

  // Immediate initial write to disk
  try {
    const data = rawDb.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (e) {}
}
