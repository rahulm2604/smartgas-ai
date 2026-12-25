export type GasStatus = 'SAFE' | 'WARNING' | 'DANGER';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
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

export interface HouseRoom {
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

export interface AIAnalysisResult {
  safetyScore: number; // 0 - 100
  riskLevel: 'LOW RISK' | 'MEDIUM RISK' | 'HIGH RISK' | 'CRITICAL';
  detectedPattern: 'Normal Pattern' | 'Gradual Increase' | 'Sudden Spike' | 'Repeated Warning' | 'Possible Leakage Pattern';
  rateOfChange: number;
  confidence: number;
  explanation: string;
  recommendations: string[];
  estimatedTimeToThreshold: string | null;
  timestamp: string;
}

export interface TelemetryPacket {
  id?: number;
  gasLevel: number;
  risk: RiskLevel;
  status: GasStatus;
  isExtremeGas?: boolean;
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
  rooms?: HouseRoom[];
  fireEmergency?: FireEmergencyState;
  lpg?: LpgState;
}

export interface SensorReading {
  id: number;
  gasLevel: number;
  risk: RiskLevel;
  status: GasStatus;
  timestamp: string;
}

export interface AlertItem {
  id: number;
  timestamp: string;
  gasLevel: number;
  risk: string;
  alertType: string;
  actionTaken: string;
  status: 'Active' | 'Acknowledged' | 'Resolved';
  acknowledgedAt?: string | null;
}

export interface LpgBooking {
  bookingId: string;
  agencyName: string;
  customerName: string;
  mobileNumber: string;
  consumerNumber: string;
  deliveryAddress: string;
  bookingDate: string;
  cylinderStatus: string;
  paymentStatus: string;
  deliveryStatus: string;
  bookingType: 'DEMO' | 'REDIRECTED';
}

export interface RoomFireEvent {
  eventId: number;
  roomId: number;
  roomName: string;
  detectionTime: string;
  temperature: number;
  flameStatus: string;
  sprinklerActivationTime?: string;
  resolutionTime?: string;
  eventStatus: string;
}

export interface ElectricalSafetyEvent {
  id: number;
  eventType: string;
  powerStatus: 'ON' | 'OFF';
  triggerReason: string;
  ppmLevel?: number;
  roomName?: string;
  timestamp: string;
}

export interface EmergencyEvent {
  id: number;
  category: string;
  severity: string;
  details: string;
  affectedRoom?: string;
  gasPpm?: number;
  powerCut: number;
  sprinklersEngaged?: string;
  timestamp: string;
  resolvedAt?: string;
}

export interface FuelConsumptionRecord {
  id: number;
  cylinderId: number;
  percentage: number;
  gasWeightKg: number;
  recordedAt: string;
}

export interface RefillNotification {
  id: number;
  cylinderId: number;
  notificationType: string;
  message: string;
  percentage: number;
  createdAt: string;
  acknowledged: number;
}

export interface SystemSettings {
  warningThreshold: number;
  dangerThreshold: number;
  simulationSpeed: SimulationSpeed;
  autoSafetyResponse: boolean;
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  darkMode: boolean;
}

export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
}