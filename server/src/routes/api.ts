import { Router, Request, Response } from 'express';
import { db } from '../database/db.js';
import { simulator } from '../simulation/sensorSimulator.js';

export const apiRouter = Router();

// ----------------------------------------------------
// AUTHENTICATION
// ----------------------------------------------------
apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.prepare('SELECT id, email, password, name, role FROM users WHERE email = ?').get(email) as any;
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Return user info and simulated auth token
  return res.json({
    token: `token_${user.id}_${Date.now()}`,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  });
});

// ----------------------------------------------------
// SYSTEM STATUS & TELEMETRY
// ----------------------------------------------------
apiRouter.get('/status', (req: Request, res: Response) => {
  const telemetry = simulator.getTelemetryPacket();
  const totalReadings = (db.prepare('SELECT COUNT(*) as c FROM sensor_readings').get() as any).c;
  const totalAlerts = (db.prepare('SELECT COUNT(*) as c FROM alerts').get() as any).c;
  const activeAlerts = (db.prepare("SELECT COUNT(*) as c FROM alerts WHERE status = 'Active'").get() as any).c;

  res.json({
    system: 'SmartGas AI',
    version: '1.0.0',
    deviceStatus: 'SIMULATED ONLINE',
    hardwareRequired: false,
    environment: 'Software Simulation',
    uptimeSeconds: Math.round(process.uptime()),
    telemetry,
    stats: {
      totalReadings,
      totalAlerts,
      activeAlerts
    }
  });
});

// ----------------------------------------------------
// SENSOR READINGS
// ----------------------------------------------------
apiRouter.get('/sensor-readings', (req: Request, res: Response) => {
  const { range = '15m', limit = 100 } = req.query;

  let timeFilter = "datetime('now', '-15 minutes')";
  if (range === '5m') timeFilter = "datetime('now', '-5 minutes')";
  else if (range === '15m') timeFilter = "datetime('now', '-15 minutes')";
  else if (range === '1h') timeFilter = "datetime('now', '-1 hour')";
  else if (range === '24h') timeFilter = "datetime('now', '-24 hours')";

  try {
    // If table has data with standard ISO timestamps, get latest readings
    const rows = db.prepare(`
      SELECT id, gas_level as gasLevel, risk, status, timestamp 
      FROM sensor_readings 
      WHERE timestamp >= ${timeFilter}
      ORDER BY id ASC
      LIMIT ?
    `).all(Number(limit));

    // If query returned few points (e.g. system just started), fallback to last N readings
    if (rows.length < 15) {
      const fallbackRows = db.prepare(`
        SELECT id, gas_level as gasLevel, risk, status, timestamp 
        FROM sensor_readings 
        ORDER BY id DESC 
        LIMIT ?
      `).all(Number(limit)) as any[];
      return res.json(fallbackRows.reverse());
    }

    return res.json(rows);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/sensor-readings', (req: Request, res: Response) => {
  const { gasLevel } = req.body;
  if (typeof gasLevel !== 'number') {
    return res.status(400).json({ error: 'gasLevel number is required' });
  }

  const status = gasLevel >= 600 ? 'DANGER' : (gasLevel >= 300 ? 'WARNING' : 'SAFE');
  const risk = gasLevel >= 600 ? 'CRITICAL' : (gasLevel >= 450 ? 'HIGH' : (gasLevel >= 300 ? 'MEDIUM' : 'LOW'));
  const timestamp = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO sensor_readings (gas_level, risk, status, timestamp)
    VALUES (?, ?, ?, ?)
  `).run(gasLevel, risk, status, timestamp);

  return res.json({ id: info.lastInsertRowid, gasLevel, risk, status, timestamp });
});

// ----------------------------------------------------
// ALERTS
// ----------------------------------------------------
apiRouter.get('/alerts', (req: Request, res: Response) => {
  const { status, risk, search } = req.query;

  let query = 'SELECT id, timestamp, gas_level as gasLevel, risk, alert_type as alertType, action_taken as actionTaken, status, acknowledged_at as acknowledgedAt FROM alerts WHERE 1=1';
  const params: any[] = [];

  if (status && status !== 'all') {
    query += ' AND status = ?';
    params.push(status);
  }

  if (risk && risk !== 'all') {
    query += ' AND risk = ?';
    params.push(risk);
  }

  if (search) {
    query += ' AND (alert_type LIKE ? OR action_taken LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ' ORDER BY id DESC LIMIT 100';

  try {
    const alerts = db.prepare(query).all(...params);
    res.json(alerts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/alerts', (req: Request, res: Response) => {
  const { gasLevel, risk, alertType, actionTaken } = req.body;
  const timestamp = new Date().toISOString();

  const info = db.prepare(`
    INSERT INTO alerts (timestamp, gas_level, risk, alert_type, action_taken, status)
    VALUES (?, ?, ?, ?, ?, 'Active')
  `).run(timestamp, gasLevel || 500, risk || 'HIGH', alertType || 'Manual Alert', actionTaken || 'Exhaust Fan ON');

  res.json({ id: info.lastInsertRowid, success: true });
});

apiRouter.delete('/alerts/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  db.prepare('DELETE FROM alerts WHERE id = ?').run(id);
  res.json({ success: true, message: `Alert #${id} deleted` });
});

apiRouter.post('/alerts/:id/ack', (req: Request, res: Response) => {
  const { id } = req.params;
  db.prepare(`
    UPDATE alerts 
    SET status = 'Acknowledged', acknowledged_at = CURRENT_TIMESTAMP 
    WHERE id = ?
  `).run(id);
  simulator.acknowledgeActiveAlert();
  res.json({ success: true, message: `Alert #${id} acknowledged` });
});

// ----------------------------------------------------
// ANALYTICS
// ----------------------------------------------------
apiRouter.get('/analytics', (req: Request, res: Response) => {
  try {
    const stats = db.prepare(`
      SELECT 
        AVG(gas_level) as avgGas,
        MAX(gas_level) as maxGas,
        MIN(gas_level) as minGas,
        COUNT(*) as totalCount
      FROM sensor_readings
    `).get() as any;

    const alertCounts = db.prepare(`
      SELECT 
        COUNT(*) as totalAlerts,
        SUM(CASE WHEN risk = 'CRITICAL' OR risk = 'HIGH' THEN 1 ELSE 0 END) as dangerEvents,
        SUM(CASE WHEN risk = 'MEDIUM' THEN 1 ELSE 0 END) as warningEvents
      FROM alerts
    `).get() as any;

    const leakEventsCount = (db.prepare(`
      SELECT COUNT(*) as c FROM simulation_events WHERE event_type IN ('LEAK_TRIGGERED', 'SPIKE_TRIGGERED')
    `).get() as any).c;

    const safetyActionsCount = (db.prepare(`
      SELECT COUNT(*) as c FROM alerts WHERE action_taken LIKE '%Exhaust%'
    `).get() as any).c;

    // Daily breakdown (grouped by 2-hour slots for the past 24 hours)
    const hourlyTrend = db.prepare(`
      SELECT 
        strftime('%H:00', timestamp) as hour,
        ROUND(AVG(gas_level)) as avgGas,
        MAX(gas_level) as peakGas
      FROM sensor_readings 
      GROUP BY hour 
      ORDER BY hour ASC 
      LIMIT 24
    `).all();

    // Risk distribution
    const riskDistribution = db.prepare(`
      SELECT 
        risk, 
        COUNT(*) as count 
      FROM sensor_readings 
      GROUP BY risk
    `).all();

    // Weekly Simulated Pattern (7 days representation)
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const weeklyData = days.map((day, idx) => ({
      day,
      avgPpm: Math.round(180 + Math.sin(idx) * 45 + (idx === 3 || idx === 5 ? 80 : 0)),
      peakPpm: Math.round(280 + Math.cos(idx) * 60 + (idx === 3 ? 420 : (idx === 5 ? 310 : 0))),
      alerts: idx === 3 ? 3 : (idx === 5 ? 1 : 0)
    }));

    // Alert types distribution
    const alertTypes = db.prepare(`
      SELECT alert_type as name, COUNT(*) as value 
      FROM alerts 
      GROUP BY alert_type
    `).all();

    res.json({
      summary: {
        avgGas: Math.round(stats.avgGas || 210),
        maxGas: Math.round(stats.maxGas || 420),
        minGas: Math.round(stats.minGas || 135),
        totalReadings: stats.totalCount || 0,
        totalAlerts: alertCounts.totalAlerts || 0,
        dangerEvents: alertCounts.dangerEvents || 0,
        warningEvents: alertCounts.warningEvents || 0,
        leakEvents: leakEventsCount || 0,
        safetyActions: safetyActionsCount || 0
      },
      hourlyTrend,
      riskDistribution,
      weeklyData,
      alertTypes: alertTypes.length > 0 ? alertTypes : [
        { name: 'Gas Threshold Warning', value: 4 },
        { name: 'Gas Leak Detected', value: 2 },
        { name: 'Sudden Gas Spike', value: 1 }
      ]
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// SETTINGS
// ----------------------------------------------------
apiRouter.get('/settings', (req: Request, res: Response) => {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const settingsObj: Record<string, any> = {};
  for (const r of rows) {
    if (r.value === 'true') settingsObj[r.key] = true;
    else if (r.value === 'false') settingsObj[r.key] = false;
    else if (!isNaN(Number(r.value))) settingsObj[r.key] = Number(r.value);
    else settingsObj[r.key] = r.value;
  }
  res.json(settingsObj);
});

apiRouter.put('/settings', (req: Request, res: Response) => {
  const updates = req.body;
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  
  const updateMany = db.transaction(() => {
    for (const [key, value] of Object.entries(updates)) {
      stmt.run(key, String(value));
    }
  });
  updateMany();

  simulator.loadSettings();
  res.json({ success: true, message: 'Settings updated successfully' });
});

// ----------------------------------------------------
// SIMULATION CONTROL CENTER
// ----------------------------------------------------
apiRouter.post('/simulation/start', (req: Request, res: Response) => {
  simulator.start();
  res.json({ success: true, message: 'Simulation started' });
});

apiRouter.post('/simulation/stop', (req: Request, res: Response) => {
  simulator.stop();
  res.json({ success: true, message: 'Simulation paused' });
});

apiRouter.post('/simulation/leak', (req: Request, res: Response) => {
  simulator.triggerLeak();
  res.json({ success: true, message: 'Simulated gas leak triggered' });
});

apiRouter.post('/simulation/spike', (req: Request, res: Response) => {
  simulator.triggerSpike();
  res.json({ success: true, message: 'Simulated gas spike triggered' });
});

apiRouter.post('/simulation/safe', (req: Request, res: Response) => {
  simulator.returnToSafe();
  res.json({ success: true, message: 'Returning to safe levels' });
});

apiRouter.post('/simulation/reset', (req: Request, res: Response) => {
  simulator.resetSimulation();
  res.json({ success: true, message: 'Simulation reset to baseline' });
});

apiRouter.post('/simulation/speed', (req: Request, res: Response) => {
  const { speed } = req.body;
  if (!['slow', 'normal', 'fast'].includes(speed)) {
    return res.status(400).json({ error: 'Speed must be slow, normal, or fast' });
  }
  simulator.setSpeed(speed);
  res.json({ success: true, speed });
});

apiRouter.post('/simulation/acknowledge', (req: Request, res: Response) => {
  simulator.acknowledgeActiveAlert();
  res.json({ success: true, message: 'Active alert acknowledged' });
});

// ----------------------------------------------------
// POWER & ELECTRICAL SAFETY (MODULE 1)
// ----------------------------------------------------
apiRouter.get('/power', (req: Request, res: Response) => {
  const telemetry = simulator.getTelemetryPacket();
  const lastEvent = db.prepare('SELECT * FROM electrical_safety_events ORDER BY id DESC LIMIT 1').get();
  res.json({
    status: telemetry.actuators.mainPower,
    safetyMode: telemetry.actuators.safetyMode,
    lastEvent
  });
});

apiRouter.post('/power/set', (req: Request, res: Response) => {
  const { status, reason, room } = req.body;
  if (status !== 'ON' && status !== 'OFF') {
    return res.status(400).json({ error: 'Status must be ON or OFF' });
  }
  simulator.setMainPower(status, reason || 'Manual toggle', undefined, room);
  res.json({ success: true, powerStatus: status, message: `Power switched ${status}` });
});

apiRouter.get('/electrical-safety-events', (req: Request, res: Response) => {
  try {
    const events = db.prepare('SELECT id, event_type as eventType, power_status as powerStatus, trigger_reason as triggerReason, ppm_level as ppmLevel, room_name as roomName, timestamp FROM electrical_safety_events ORDER BY id DESC LIMIT 100').all();
    res.json(events);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// WHOLE-HOUSE CONNECTED ROOMS & FIRE SAFETY (MODULE 2)
// ----------------------------------------------------
apiRouter.get('/rooms', (req: Request, res: Response) => {
  const rooms = simulator.getRooms();
  const fireEmergency = simulator.getFireEmergencyState();
  res.json({ rooms, fireEmergency });
});

apiRouter.post('/rooms', (req: Request, res: Response) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Valid room name is required' });
  }
  const created = simulator.addRoom(name.trim());
  res.json(created);
});

apiRouter.put('/rooms/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const updated = simulator.updateRoomName(Number(id), name.trim());
  res.json(updated || { success: true });
});

apiRouter.delete('/rooms/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  simulator.deleteRoom(Number(id));
  res.json({ success: true, message: `Room #${id} removed` });
});

apiRouter.post('/rooms/:id/trigger-fire', (req: Request, res: Response) => {
  const { id } = req.params;
  simulator.triggerRoomFire(Number(id));
  res.json({ success: true, message: `Fire triggered in room #${id}` });
});

apiRouter.post('/rooms/:id/set-temp', (req: Request, res: Response) => {
  const { id } = req.params;
  const { temperature } = req.body;
  if (typeof temperature !== 'number') return res.status(400).json({ error: 'Numeric temperature required' });
  simulator.setRoomTemperature(Number(id), temperature);
  res.json({ success: true });
});

apiRouter.post('/rooms/:id/set-flame', (req: Request, res: Response) => {
  const { id } = req.params;
  const { flameStatus } = req.body;
  if (flameStatus !== 'DETECTED' && flameStatus !== 'NOT DETECTED') {
    return res.status(400).json({ error: 'flameStatus must be DETECTED or NOT DETECTED' });
  }
  simulator.setRoomFlameStatus(Number(id), flameStatus);
  res.json({ success: true });
});

apiRouter.post('/rooms/:id/reset', (req: Request, res: Response) => {
  const { id } = req.params;
  simulator.resetRoom(Number(id));
  res.json({ success: true, message: `Room #${id} reset` });
});

apiRouter.post('/rooms/reset-all', (req: Request, res: Response) => {
  simulator.resetAllRooms();
  res.json({ success: true, message: 'All rooms reset to nominal baseline' });
});

apiRouter.get('/room-fire-events', (req: Request, res: Response) => {
  try {
    const events = db.prepare(`
      SELECT 
        event_id as eventId, 
        room_id as roomId, 
        room_name as roomName, 
        detection_time as detectionTime, 
        temperature, 
        flame_status as flameStatus, 
        sprinkler_activation_time as sprinklerActivationTime, 
        resolution_time as resolutionTime, 
        event_status as eventStatus 
      FROM room_fire_events 
      ORDER BY event_id DESC 
      LIMIT 100
    `).all();
    res.json(events);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// LPG FUEL LEVEL MONITORING & PREDICTION (MODULE 3, 4, 6)
// ----------------------------------------------------
apiRouter.get('/lpg/status', (req: Request, res: Response) => {
  const lpg = simulator.getLpgState();
  res.json(lpg);
});

apiRouter.post('/lpg/set-level', (req: Request, res: Response) => {
  const { percentage } = req.body;
  if (typeof percentage !== 'number' || percentage < 0 || percentage > 100) {
    return res.status(400).json({ error: 'Percentage must be between 0 and 100' });
  }
  simulator.setLpgPercentage(percentage);
  res.json({ success: true, lpg: simulator.getLpgState() });
});

apiRouter.post('/lpg/start', (req: Request, res: Response) => {
  simulator.startLpgSimulation();
  res.json({ success: true, message: 'LPG consumption simulation started' });
});

apiRouter.post('/lpg/pause', (req: Request, res: Response) => {
  simulator.pauseLpgSimulation();
  res.json({ success: true, message: 'LPG consumption simulation paused' });
});

apiRouter.post('/lpg/reset', (req: Request, res: Response) => {
  simulator.resetLpgTo100();
  res.json({ success: true, message: 'LPG level reset to 100%' });
});

apiRouter.get('/lpg/consumption-history', (req: Request, res: Response) => {
  try {
    const history = db.prepare('SELECT id, cylinder_id as cylinderId, percentage, gas_weight_kg as gasWeightKg, recorded_at as recordedAt FROM fuel_consumption ORDER BY id DESC LIMIT 50').all();
    res.json(history);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.get('/lpg/refill-notifications', (req: Request, res: Response) => {
  try {
    const notifications = db.prepare('SELECT id, cylinder_id as cylinderId, notification_type as notificationType, message, percentage, created_at as createdAt, acknowledged FROM refill_notifications ORDER BY id DESC LIMIT 50').all();
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/lpg/refill-notifications/:id/ack', (req: Request, res: Response) => {
  const { id } = req.params;
  db.prepare('UPDATE refill_notifications SET acknowledged = 1 WHERE id = ?').run(id);
  res.json({ success: true });
});

// ----------------------------------------------------
// SMART LPG BOOKINGS (MODULE 5)
// ----------------------------------------------------
apiRouter.get('/bookings', (req: Request, res: Response) => {
  try {
    const bookings = db.prepare(`
      SELECT 
        booking_id as bookingId, 
        agency_name as agencyName, 
        customer_name as customerName, 
        mobile_number as mobileNumber, 
        consumer_number as consumerNumber, 
        delivery_address as deliveryAddress, 
        booking_date as bookingDate, 
        cylinder_status as cylinderStatus, 
        payment_status as paymentStatus, 
        delivery_status as deliveryStatus, 
        booking_type as bookingType 
      FROM lpg_bookings 
      ORDER BY booking_date DESC 
      LIMIT 100
    `).all();
    res.json(bookings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

apiRouter.post('/bookings', (req: Request, res: Response) => {
  const { 
    customerName, 
    mobileNumber, 
    consumerNumber, 
    agencyName, 
    deliveryAddress, 
    bookingType = 'DEMO' 
  } = req.body;

  if (!customerName || !mobileNumber || !agencyName) {
    return res.status(400).json({ error: 'Customer Name, Mobile Number and Agency Name are required' });
  }

  const prefix = agencyName.toLowerCase().includes('indane') ? 'IND'
    : agencyName.toLowerCase().includes('bharat') ? 'BPCL'
    : 'HP';
  const randomSuffix = Math.floor(100000 + Math.random() * 900000);
  const bookingId = `${prefix}-${randomSuffix}`;
  const nowIso = new Date().toISOString();

  const isDemo = bookingType === 'DEMO';
  const cylinderStatus = isDemo ? 'Booking Confirmed' : 'Redirected to Agency';
  const deliveryStatus = isDemo ? 'Order Placed (Demo)' : 'Pending Agency Confirmation';

  db.prepare(`
    INSERT INTO lpg_bookings (
      booking_id, agency_name, customer_name, mobile_number, consumer_number, 
      delivery_address, booking_date, cylinder_status, payment_status, delivery_status, booking_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, ?)
  `).run(
    bookingId, agencyName, customerName, mobileNumber, consumerNumber || 'N/A', 
    deliveryAddress || 'Registered Address', nowIso, cylinderStatus, deliveryStatus, bookingType
  );

  res.json({
    success: true,
    bookingId,
    agencyName,
    customerName,
    cylinderStatus,
    deliveryStatus,
    bookingDate: nowIso,
    message: isDemo ? 'Demo booking confirmed successfully!' : 'Agency platform redirect initiated.'
  });
});

apiRouter.put('/bookings/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { cylinderStatus, deliveryStatus, paymentStatus } = req.body;

  db.prepare(`
    UPDATE lpg_bookings 
    SET cylinder_status = COALESCE(?, cylinder_status),
        delivery_status = COALESCE(?, delivery_status),
        payment_status = COALESCE(?, payment_status)
    WHERE booking_id = ?
  `).run(cylinderStatus, deliveryStatus, paymentStatus, id);

  res.json({ success: true, message: `Booking ${id} status updated` });
});

// ----------------------------------------------------
// EMERGENCY EVENTS AUDIT TRAIL
// ----------------------------------------------------
apiRouter.get('/emergency-history', (req: Request, res: Response) => {
  try {
    const events = db.prepare(`
      SELECT 
        id, 
        category, 
        severity, 
        details, 
        affected_room as affectedRoom, 
        gas_ppm as gasPpm, 
        power_cut as powerCut, 
        sprinklers_engaged as sprinklersEngaged, 
        timestamp, 
        resolved_at as resolvedAt 
      FROM emergency_events 
      ORDER BY id DESC 
      LIMIT 100
    `).all();
    res.json(events);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ----------------------------------------------------
// DATA EXPORT (CSV)
// ----------------------------------------------------
apiRouter.get('/export/csv/:type', (req: Request, res: Response) => {
  const { type } = req.params;

  if (type === 'readings') {
    const rows = db.prepare('SELECT id, timestamp, gas_level, risk, status FROM sensor_readings ORDER BY id DESC LIMIT 500').all() as any[];
    let csv = 'ID,Timestamp,Gas_Level_PPM,Risk,Status\n';
    rows.forEach(r => {
      csv += `${r.id},"${r.timestamp}",${r.gas_level},"${r.risk}","${r.status}"\n`;
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="smartgas_readings.csv"');
    return res.send(csv);
  }

  if (type === 'alerts') {
    const rows = db.prepare('SELECT id, timestamp, gas_level, risk, alert_type, action_taken, status, acknowledged_at FROM alerts ORDER BY id DESC').all() as any[];
    let csv = 'ID,Timestamp,Gas_Level_PPM,Risk,Alert_Type,Action_Taken,Status,Acknowledged_At\n';
    rows.forEach(r => {
      csv += `${r.id},"${r.timestamp}",${r.gas_level},"${r.risk}","${r.alert_type}","${r.action_taken}","${r.status}","${r.acknowledged_at || 'N/A'}"\n`;
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="smartgas_alerts.csv"');
    return res.send(csv);
  }

  if (type === 'analytics') {
    const stats = db.prepare('SELECT AVG(gas_level) as avgGas, MAX(gas_level) as maxGas, MIN(gas_level) as minGas, COUNT(*) as total FROM sensor_readings').get() as any;
    let csv = 'Metric,Value\n';
    csv += `Average Gas Level (PPM),${Math.round(stats.avgGas || 0)}\n`;
    csv += `Maximum Gas Level (PPM),${stats.maxGas || 0}\n`;
    csv += `Minimum Gas Level (PPM),${stats.minGas || 0}\n`;
    csv += `Total Recorded Readings,${stats.total || 0}\n`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="smartgas_analytics_summary.csv"');
    return res.send(csv);
  }

  return res.status(400).json({ error: 'Unknown export type. Use readings, alerts, or analytics.' });
});
