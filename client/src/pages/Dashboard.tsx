import React from 'react';
import { 
  Gauge, 
  AlertTriangle, 
  ShieldCheck, 
  Flame, 
  Activity, 
  Zap, 
  RotateCcw, 
  Sparkles, 
  ArrowUpRight, 
  CheckCircle2, 
  Radio, 
  Fuel, 
  Calendar, 
  Droplets, 
  ShoppingCart,
  ZapOff
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { ActuatorsPanel } from '../components/ActuatorsPanel';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

interface DashboardProps {
  onNavigate: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { 
    telemetry, 
    history, 
    actuators, 
    simulateLeak, 
    simulateSafe, 
    resetSimulation 
  } = useSimulation();

  const gasLevel = telemetry?.gasLevel || 0;
  const status = telemetry?.status || 'SAFE';
  const riskScore = telemetry?.riskScore || 0;
  const isDanger = status === 'DANGER';
  const isWarning = status === 'WARNING';
  const isExtreme = gasLevel >= 900;

  const lpg = telemetry?.lpg || {
    currentPercentage: 75,
    remainingKg: 10.65,
    estimatedRemainingDays: 30,
    status: 'NORMAL' as const
  };

  const fireEmergency = telemetry?.fireEmergency || {
    isEmergency: false,
    affectedRooms: [],
    activeSprinklerCount: 0,
    message: null
  };

  const mainPower = actuators.mainPower || 'ON';
  const isPowerOn = mainPower === 'ON';

  return (
    <div className="space-y-6">
      {/* Top Welcome / Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-[#111827] to-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-white">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-400 mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Virtual IoT Monitoring Node • Node-01 (Main Zone)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            SmartGas AI Master Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Software-only integrated platform for real-time gas monitoring, whole-house room-wise fire detection, automated sprinklers, electrical safety, and LPG fuel management.
          </p>
        </div>

        {/* Action Controls & Gas Leak Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => simulateLeak()}
            className="py-3 px-5 rounded-2xl bg-gradient-to-r from-rose-600 via-rose-500 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-extrabold text-xs tracking-wider uppercase shadow-xl shadow-rose-950/50 active:scale-95 transition-all flex items-center space-x-2 animate-pulse"
          >
            <Flame className="w-4 h-4" />
            <span>🚨 Simulate Gas Leak</span>
          </button>

          <button
            onClick={() => simulateSafe()}
            className="py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 font-semibold text-xs transition active:scale-95 flex items-center space-x-1.5"
            title="Ventilate room and return to normal ppm"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Ventilate Safe</span>
          </button>

          <button
            onClick={() => resetSimulation()}
            className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition active:scale-95"
            title="Reset Simulation State"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* MODULE 7: 8 SUMMARY KPI CARDS */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            System Telemetry & Multi-Module Status (Module 7)
          </h2>
          <span className="text-[11px] font-mono text-emerald-500 flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>REAL-TIME SOCKET SYNC</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
          {/* 1. Live Gas PPM */}
          <div 
            onClick={() => onNavigate('live-monitoring')}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-500/50 transition relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <span>1. Gas PPM</span>
              <Gauge className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="mt-2">
              <div className={`text-xl font-black font-mono tracking-tight ${
                isExtreme ? 'text-rose-500 animate-pulse' : isDanger ? 'text-rose-400' : isWarning ? 'text-amber-400' : 'text-slate-900 dark:text-white'
              }`}>
                {gasLevel} <span className="text-[10px] font-normal text-slate-400">ppm</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5 font-semibold">
                {isExtreme ? 'EXTREME LEAK' : status}
              </div>
            </div>
            <div className={`absolute bottom-0 left-0 right-0 h-1 ${
              isExtreme ? 'bg-red-600 animate-pulse' : isDanger ? 'bg-rose-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
            }`} />
          </div>

          {/* 2. LPG Fuel Percentage */}
          <div 
            onClick={() => onNavigate('lpg-management')}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-500/50 transition relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <span>2. LPG Level</span>
              <Fuel className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="mt-2">
              <div className="text-xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
                {lpg.currentPercentage}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {lpg.remainingKg} kg / 14.2kg
              </div>
            </div>
          </div>

          {/* 3. Estimated Remaining Days */}
          <div 
            onClick={() => onNavigate('consumption-analytics')}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-500/50 transition relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <span>3. Est. Days</span>
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="mt-2">
              <div className="text-xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
                {lpg.estimatedRemainingDays} <span className="text-[10px] font-normal text-slate-400">Days</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                AI Depletion Est.
              </div>
            </div>
          </div>

          {/* 4. Simulated Main Power Status */}
          <div 
            onClick={() => onNavigate('electrical-safety')}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-500/50 transition relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <span>4. Main Power</span>
              {isPowerOn ? <Zap className="w-3.5 h-3.5 text-emerald-500" /> : <ZapOff className="w-3.5 h-3.5 text-rose-500" />}
            </div>
            <div className="mt-2">
              <div className={`text-base font-black tracking-tight ${isPowerOn ? 'text-emerald-500' : 'text-rose-500 animate-pulse'}`}>
                POWER {mainPower}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {isPowerOn ? '230V Energized' : 'Circuit Isolated'}
              </div>
            </div>
          </div>

          {/* 5. Fire Detection Status */}
          <div 
            onClick={() => onNavigate('fire-safety')}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-500/50 transition relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <span>5. Fire Status</span>
              <Flame className={`w-3.5 h-3.5 ${fireEmergency.isEmergency ? 'text-rose-500 animate-bounce' : 'text-emerald-500'}`} />
            </div>
            <div className="mt-2">
              <div className={`text-base font-black tracking-tight ${
                fireEmergency.isEmergency ? 'text-rose-500 animate-pulse' : 'text-emerald-500'
              }`}>
                {fireEmergency.isEmergency ? 'FIRE OUTBREAK' : 'NOMINAL'}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                {fireEmergency.isEmergency ? fireEmergency.affectedRooms.join(', ') : 'All Rooms Normal'}
              </div>
            </div>
          </div>

          {/* 6. Room-Wise Sprinkler Status */}
          <div 
            onClick={() => onNavigate('fire-safety')}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-500/50 transition relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <span>6. Sprinklers</span>
              <Droplets className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="mt-2">
              <div className={`text-base font-black tracking-tight ${
                fireEmergency.activeSprinklerCount > 0 ? 'text-cyan-400 font-mono animate-pulse' : 'text-slate-900 dark:text-white'
              }`}>
                {fireEmergency.activeSprinklerCount > 0 ? `${fireEmergency.activeSprinklerCount} ACTIVE` : 'ALL OFF'}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Localized Isolation
              </div>
            </div>
          </div>

          {/* 7. Emergency Safety Mode */}
          <div 
            onClick={() => onNavigate('electrical-safety')}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-500/50 transition relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <span>7. Safety Mode</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="mt-2">
              <div className={`text-base font-black tracking-tight ${
                actuators.safetyMode === 'ACTIVE' ? 'text-rose-500 animate-pulse' : 'text-emerald-500'
              }`}>
                {actuators.safetyMode === 'ACTIVE' ? 'ACTIVE' : 'STANDBY'}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Auto Autonomous
              </div>
            </div>
          </div>

          {/* 8. LPG Booking Status */}
          <div 
            onClick={() => onNavigate('smart-booking')}
            className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-emerald-500/50 transition relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500 text-[10px] font-bold uppercase tracking-wider">
              <span>8. LPG Booking</span>
              <ShoppingCart className="w-3.5 h-3.5 text-emerald-500" />
            </div>
            <div className="mt-2">
              <div className="text-base font-black text-emerald-500 tracking-tight">
                ACTIVE
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                Indane • BPCL • HP
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Actuators Panel */}
      <ActuatorsPanel actuators={actuators} />

      {/* Live Waveform Trend & AI Safety Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Trend Preview (2 columns) */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center space-x-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>Real-Time Gas Concentration Trend (Live Feed)</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Continuous software telemetry stream with 300 PPM (Warning), 600 PPM (Danger), and 900 PPM (Extreme) markers
              </p>
            </div>
            <button
              onClick={() => onNavigate('live-monitoring')}
              className="text-xs font-semibold text-emerald-500 hover:text-emerald-400 flex items-center space-x-1"
            >
              <span>Full Screen</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history.length > 0 ? history : [{ time: '00:00', gasLevel: 180 }]}>
                <defs>
                  <linearGradient id="gasGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isExtreme ? '#dc2626' : isDanger ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981'} stopOpacity={0.4}/>
                    <stop offset="95%" stopColor={isExtreme ? '#dc2626' : isDanger ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981'} stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 'dataMax + 100']} unit=" ppm" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderRadius: '12px', 
                    border: '1px solid #334155',
                    color: '#f8fafc',
                    fontSize: '12px'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="gasLevel" 
                  name="Gas (ppm)"
                  stroke={isExtreme ? '#dc2626' : isDanger ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981'} 
                  strokeWidth={2.5}
                  fillOpacity={1} 
                  fill="url(#gasGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Gas Safety Summary Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">AI Safety Intelligence</h4>
                  <p className="text-[10px] text-slate-500">Autonomous Pattern Assessment</p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                LOCAL ENGINE
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Detected Pattern:</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-0.5 block">
                  {telemetry?.aiAnalysis.detectedPattern || 'Normal Pattern'}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">AI Explanation:</span>
                <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed text-[11px]">
                  {telemetry?.aiAnalysis.explanation || 'Baseline readings detected. Safety indices nominal.'}
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('ai-analysis')}
            className="w-full mt-4 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition flex items-center justify-center space-x-1.5"
          >
            <span>View Full AI Safety Engine</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};