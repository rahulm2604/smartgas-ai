import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  TelemetryPacket, 
  GasStatus, 
  RiskLevel, 
  ActuatorState, 
  SimulationMode, 
  SimulationSpeed,
  HouseRoom,
  LpgState,
  FireEmergencyState
} from '../types';
import { useSound } from './SoundContext';
import { api } from '../services/api';

interface HistoryPoint {
  time: string;
  gasLevel: number;
  status: GasStatus;
  risk: RiskLevel;
}

interface NotificationItem {
  id: string;
  type: 'safe' | 'warning' | 'danger' | 'ai' | 'info';
  title: string;
  message: string;
  time: string;
}

interface SimulationContextType {
  isConnected: boolean;
  telemetry: TelemetryPacket | null;
  history: HistoryPoint[];
  actuators: ActuatorState;
  notifications: NotificationItem[];
  isEmergencyAlertOpen: boolean;
  setIsEmergencyAlertOpen: (open: boolean) => void;
  // Extreme Gas Leakage (Module 1)
  isExtremeGasModalOpen: boolean;
  setIsExtremeGasModalOpen: (open: boolean) => void;
  extremeGasDismissedForSession: boolean;
  handleTurnOffPower: () => Promise<void>;
  handleKeepPowerOn: () => void;
  // LPG Refill & Booking (Module 4 & 5)
  isRefillModalOpen: boolean;
  setIsRefillModalOpen: (open: boolean) => void;
  isBookingModalOpen: boolean;
  setIsBookingModalOpen: (open: boolean) => void;
  selectedAgency: string;
  setSelectedAgency: (agency: string) => void;
  openBookingModal: (agency?: string) => void;
  closeBookingModal: () => void;
  // Controls
  simulateLeak: () => void;
  simulateSpike: () => void;
  simulateSafe: () => void;
  resetSimulation: () => void;
  pauseSimulation: () => void;
  resumeSimulation: () => void;
  setSpeed: (speed: SimulationSpeed) => void;
  acknowledgeEmergency: () => void;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;
  // Electrical Power
  setMainPower: (status: 'ON' | 'OFF', reason?: string, room?: string) => Promise<void>;
  // Room Fire Controls (Module 2)
  triggerRoomFire: (roomId: number) => Promise<void>;
  setRoomTemp: (roomId: number, temperature: number) => Promise<void>;
  setRoomFlame: (roomId: number, flameStatus: 'DETECTED' | 'NOT DETECTED') => Promise<void>;
  resetRoom: (roomId: number) => Promise<void>;
  resetAllRooms: () => Promise<void>;
  addRoom: (name: string) => Promise<void>;
  updateRoomName: (roomId: number, name: string) => Promise<void>;
  deleteRoom: (roomId: number) => Promise<void>;
  // LPG Controls (Module 3)
  setLpgLevel: (percentage: number) => Promise<void>;
  startLpgSim: () => Promise<void>;
  pauseLpgSim: () => Promise<void>;
  resetLpg: () => Promise<void>;
}

const SimulationContext = createContext<SimulationContextType | undefined>(undefined);

export const SimulationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { playAlarm, stopAlarm, playBeep } = useSound();

  const defaultTelemetry: TelemetryPacket = {
    gasLevel: 142,
    risk: 'LOW',
    status: 'SAFE',
    isExtremeGas: false,
    riskScore: 10,
    timestamp: new Date().toISOString(),
    actuators: {
      exhaustFan: 'OFF',
      gasShutOff: 'OPEN',
      buzzer: 'OFF',
      emergencyAlert: 'NORMAL',
      safetyMode: 'NORMAL',
      mainPower: 'ON',
      waterSprinklers: 'OFF'
    },
    simulation: {
      isRunning: true,
      mode: 'normal',
      speed: 'normal',
      intervalMs: 1500,
      totalReadingsGenerated: 1,
      cooldownRemaining: 0
    },
    aiAnalysis: {
      safetyScore: 92,
      riskLevel: 'LOW RISK',
      detectedPattern: 'Normal Pattern',
      rateOfChange: 0.1,
      confidence: 96,
      explanation: 'Atmospheric gas concentrations stable within normal baseline.',
      recommendations: ['Maintain regular ventilation', 'Ensure IoT nodes remain online'],
      estimatedTimeToThreshold: null,
      timestamp: new Date().toISOString()
    },
    rooms: [
      { roomId: 1, roomName: 'Living Room', temperature: 28.5, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
      { roomId: 2, roomName: 'Kitchen', temperature: 31.0, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
      { roomId: 3, roomName: 'Bedroom 1', temperature: 26.8, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
      { roomId: 4, roomName: 'Bedroom 2', temperature: 27.2, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
      { roomId: 5, roomName: 'Bathroom', temperature: 25.4, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
      { roomId: 6, roomName: 'Dining Room', temperature: 28.0, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' },
      { roomId: 7, roomName: 'Store Room', temperature: 26.0, flameDetectionStatus: 'NOT DETECTED', fireStatus: 'NORMAL', sprinklerStatus: 'OFF' }
    ],
    fireEmergency: {
      isEmergency: false,
      affectedRooms: [],
      activeSprinklerCount: 0,
      message: null
    },
    lpg: {
      currentPercentage: 75.0,
      capacityKg: 14.2,
      remainingKg: 10.65,
      estimatedRemainingDays: 30,
      dailyConsumptionPct: 2.5,
      weeklyConsumptionPct: 17.5,
      monthlyConsumptionPct: 75.0,
      status: 'NORMAL',
      predictedEmptyDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      isSimulating: false
    }
  };

  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [telemetry, setTelemetry] = useState<TelemetryPacket | null>(defaultTelemetry);
  const [history, setHistory] = useState<HistoryPoint[]>([
    { time: new Date(Date.now() - 4000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), gasLevel: 140, status: 'SAFE', risk: 'LOW' },
    { time: new Date(Date.now() - 2000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), gasLevel: 143, status: 'SAFE', risk: 'LOW' },
    { time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }), gasLevel: 142, status: 'SAFE', risk: 'LOW' }
  ]);
  const [actuators, setActuators] = useState<ActuatorState>(defaultTelemetry.actuators);
  const [isEmergencyAlertOpen, setIsEmergencyAlertOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Extreme Gas Leakage (900+ PPM) Modal
  const [isExtremeGasModalOpen, setIsExtremeGasModalOpen] = useState<boolean>(false);
  const [extremeGasDismissedForSession, setExtremeGasDismissedForSession] = useState<boolean>(false);

  // LPG Refill & Booking Modals
  const [isRefillModalOpen, setIsRefillModalOpen] = useState<boolean>(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState<boolean>(false);
  const [selectedAgency, setSelectedAgency] = useState<string>('Indane – Indian Oil');
  const lastLpgNotifPctRef = useRef<number>(100);

  const socketRef = useRef<Socket | null>(null);
  const prevStatusRef = useRef<GasStatus>('SAFE');
  const prevExtremeRef = useRef<boolean>(false);
  const prevPatternRef = useRef<string>('Normal Pattern');

  const addNotification = (type: NotificationItem['type'], title: string, message: string) => {
    const newNotif: NotificationItem = {
      id: `${Date.now()}_${Math.random()}`,
      type,
      title,
      message,
      time: new Date().toLocaleTimeString()
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 25));
  };

  useEffect(() => {
    const rawSocketUrl = (import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/+$/, '');
    const socketUrl = rawSocketUrl || '/';

    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      withCredentials: true
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to SmartGas AI Simulation Engine via WebSockets');
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from Simulation Engine');
    });

    socket.on('telemetry:update', (packet: TelemetryPacket) => {
      setTelemetry(packet);
      setActuators(packet.actuators);

      const timeStr = new Date(packet.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setHistory(prev => {
        const next = [...prev, { time: timeStr, gasLevel: packet.gasLevel, status: packet.status, risk: packet.risk }];
        return next.slice(-40);
      });

      // Module 1: Extreme Gas Leakage (900+ PPM) Detection
      const isExtreme = packet.gasLevel >= 900 || !!packet.isExtremeGas;
      if (isExtreme && !prevExtremeRef.current && !extremeGasDismissedForSession) {
        setIsExtremeGasModalOpen(true);
        setIsEmergencyAlertOpen(false); // extreme modal takes priority
        playAlarm();
        addNotification('danger', 'EXTREME GAS LEAKAGE DETECTED!', `Gas level reached critical ${packet.gasLevel} PPM! Electrical power cutoff recommended.`);
      }
      prevExtremeRef.current = isExtreme;

      // Status transitions
      if (packet.status !== prevStatusRef.current) {
        if (packet.status === 'DANGER' && !isExtreme) {
          setIsEmergencyAlertOpen(true);
          playAlarm();
          addNotification('danger', 'Dangerous Gas Level Detected!', `Sensor measured critical concentration of ${packet.gasLevel} ppm. Safety mode activated.`);
        } else if (packet.status === 'WARNING') {
          stopAlarm();
          playBeep();
          addNotification('warning', 'Warning Threshold Reached', `Gas level rose to ${packet.gasLevel} ppm. Auxiliary ventilation active.`);
        } else if (packet.status === 'SAFE') {
          stopAlarm();
          setIsEmergencyAlertOpen(false);
          setIsExtremeGasModalOpen(false);
          setExtremeGasDismissedForSession(false);
          addNotification('safe', 'Gas Level Returned to Normal', `Atmospheric gas stabilized at ${packet.gasLevel} ppm. System nominal.`);
        }
        prevStatusRef.current = packet.status;
      }

      // Module 4: LPG Refill Notification (<=25% and <=10%)
      if (packet.lpg) {
        const lpgPct = packet.lpg.currentPercentage;
        if (lpgPct <= 25 && lastLpgNotifPctRef.current > 25) {
          setIsRefillModalOpen(true);
          playBeep();
          addNotification('warning', 'LOW LPG LEVEL DETECTED!', `Cylinder has only ${lpgPct}% gas remaining. Estimated remaining: 5–7 days.`);
          lastLpgNotifPctRef.current = lpgPct;
        } else if (lpgPct <= 10 && lastLpgNotifPctRef.current > 10) {
          setIsRefillModalOpen(true);
          playAlarm();
          addNotification('danger', 'CRITICAL LPG LEVEL!', `Cylinder at ${lpgPct}%! Please arrange an immediate refill.`);
          lastLpgNotifPctRef.current = lpgPct;
        } else if (lpgPct > 25) {
          lastLpgNotifPctRef.current = lpgPct;
        }
      }

      // Check AI pattern transitions
      if (packet.aiAnalysis && packet.aiAnalysis.detectedPattern !== prevPatternRef.current) {
        if (packet.aiAnalysis.detectedPattern !== 'Normal Pattern') {
          addNotification('ai', `AI Pattern Detected: ${packet.aiAnalysis.detectedPattern}`, packet.aiAnalysis.explanation);
        }
        prevPatternRef.current = packet.aiAnalysis.detectedPattern;
      }

      // Buzzer sound
      if (packet.actuators.buzzer === 'ON') {
        playAlarm();
      } else if (packet.status !== 'DANGER' && !packet.fireEmergency?.isEmergency) {
        stopAlarm();
      }
    });

    return () => {
      stopAlarm();
      socket.disconnect();
    };
  }, [extremeGasDismissedForSession]);

  // ----------------------------------------------------
  // ELECTRICAL & EXTREME GAS ACTIONS
  // ----------------------------------------------------
  const handleTurnOffPower = async () => {
    setIsExtremeGasModalOpen(false);
    stopAlarm();
    await setMainPower('OFF', 'Extreme Gas Leakage (>=900 PPM) Cutoff');
    addNotification('info', 'Main Electrical Power Turned OFF', 'Simulated breaker disconnected to prevent spark ignition.');
  };

  const handleKeepPowerOn = () => {
    setIsExtremeGasModalOpen(false);
    setExtremeGasDismissedForSession(true);
    addNotification('warning', '⚠️ DANGER: Electrical Power Maintained', 'DO NOT operate switches during an active gas leak! Evacuate facility immediately.');
  };

  const setMainPower = async (status: 'ON' | 'OFF', reason?: string, room?: string) => {
    socketRef.current?.emit('power:set', { status, reason });
    await api.setMainPower(status, reason, room).catch(() => {});
  };

  // ----------------------------------------------------
  // ROOM FIRE CONTROLS
  // ----------------------------------------------------
  const triggerRoomFire = async (roomId: number) => {
    socketRef.current?.emit('room:trigger-fire', { roomId });
    await api.triggerRoomFire(roomId).catch(() => {});
    playAlarm();
  };

  const setRoomTemp = async (roomId: number, temperature: number) => {
    socketRef.current?.emit('room:set-temp', { roomId, temperature });
    await api.setRoomTemp(roomId, temperature).catch(() => {});
  };

  const setRoomFlame = async (roomId: number, flameStatus: 'DETECTED' | 'NOT DETECTED') => {
    socketRef.current?.emit('room:set-flame', { roomId, flameStatus });
    await api.setRoomFlame(roomId, flameStatus).catch(() => {});
  };

  const resetRoom = async (roomId: number) => {
    socketRef.current?.emit('room:reset', { roomId });
    await api.resetRoom(roomId).catch(() => {});
  };

  const resetAllRooms = async () => {
    socketRef.current?.emit('room:reset-all');
    await api.resetAllRooms().catch(() => {});
  };

  const addRoom = async (name: string) => {
    await api.addRoom(name).catch(() => {});
  };

  const updateRoomName = async (roomId: number, name: string) => {
    await api.updateRoomName(roomId, name).catch(() => {});
  };

  const deleteRoom = async (roomId: number) => {
    await api.deleteRoom(roomId).catch(() => {});
  };

  // ----------------------------------------------------
  // LPG FUEL CONTROLS
  // ----------------------------------------------------
  const setLpgLevel = async (percentage: number) => {
    socketRef.current?.emit('lpg:set-level', { percentage });
    await api.setLpgLevel(percentage).catch(() => {});
  };

  const startLpgSim = async () => {
    socketRef.current?.emit('lpg:start');
    await api.startLpgSim().catch(() => {});
  };

  const pauseLpgSim = async () => {
    socketRef.current?.emit('lpg:pause');
    await api.pauseLpgSim().catch(() => {});
  };

  const resetLpg = async () => {
    socketRef.current?.emit('lpg:reset');
    await api.resetLpg().catch(() => {});
  };

  const openBookingModal = (agency?: string) => {
    if (agency) setSelectedAgency(agency);
    setIsRefillModalOpen(false);
    setIsBookingModalOpen(true);
  };

  const closeBookingModal = () => {
    setIsBookingModalOpen(false);
  };

  // ----------------------------------------------------
  // GAS SIMULATION CONTROLS
  // ----------------------------------------------------
  const simulateLeak = () => {
    socketRef.current?.emit('simulation:leak');
    api.triggerSimulation('leak').catch(() => {});
  };

  const simulateSpike = () => {
    socketRef.current?.emit('simulation:spike');
    api.triggerSimulation('spike').catch(() => {});
  };

  const simulateSafe = () => {
    socketRef.current?.emit('simulation:safe');
    api.triggerSimulation('safe').catch(() => {});
    stopAlarm();
  };

  const resetSimulation = () => {
    socketRef.current?.emit('simulation:reset');
    api.triggerSimulation('reset').catch(() => {});
    stopAlarm();
    setIsEmergencyAlertOpen(false);
    setIsExtremeGasModalOpen(false);
    setExtremeGasDismissedForSession(false);
  };

  const pauseSimulation = () => {
    socketRef.current?.emit('simulation:stop');
    api.triggerSimulation('stop').catch(() => {});
  };

  const resumeSimulation = () => {
    socketRef.current?.emit('simulation:start');
    api.triggerSimulation('start').catch(() => {});
  };

  const setSpeed = (speed: SimulationSpeed) => {
    socketRef.current?.emit('simulation:speed', speed);
    api.setSpeed(speed).catch(() => {});
  };

  const acknowledgeEmergency = () => {
    setIsEmergencyAlertOpen(false);
    stopAlarm();
    socketRef.current?.emit('simulation:acknowledge');
    api.triggerSimulation('acknowledge').catch(() => {});
    addNotification('info', 'Emergency Alert Acknowledged', 'Operator verified alarm and silenced active buzzer.');
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <SimulationContext.Provider
      value={{
        isConnected,
        telemetry,
        history,
        actuators,
        notifications,
        isEmergencyAlertOpen,
        setIsEmergencyAlertOpen,
        isExtremeGasModalOpen,
        setIsExtremeGasModalOpen,
        extremeGasDismissedForSession,
        handleTurnOffPower,
        handleKeepPowerOn,
        isRefillModalOpen,
        setIsRefillModalOpen,
        isBookingModalOpen,
        setIsBookingModalOpen,
        selectedAgency,
        setSelectedAgency,
        openBookingModal,
        closeBookingModal,
        simulateLeak,
        simulateSpike,
        simulateSafe,
        resetSimulation,
        pauseSimulation,
        resumeSimulation,
        setSpeed,
        acknowledgeEmergency,
        dismissNotification,
        clearNotifications,
        setMainPower,
        triggerRoomFire,
        setRoomTemp,
        setRoomFlame,
        resetRoom,
        resetAllRooms,
        addRoom,
        updateRoomName,
        deleteRoom,
        setLpgLevel,
        startLpgSim,
        pauseLpgSim,
        resetLpg
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) throw new Error('useSimulation must be used within SimulationProvider');
  return context;
};