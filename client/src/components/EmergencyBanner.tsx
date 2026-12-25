import React from 'react';
import { AlertTriangle, ShieldCheck, Flame, Fan, Lock, BellOff } from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';

export const EmergencyBanner: React.FC = () => {
  const { isEmergencyAlertOpen, telemetry, acknowledgeEmergency, setIsEmergencyAlertOpen } = useSimulation();

  if (!isEmergencyAlertOpen || !telemetry || telemetry.status !== 'DANGER') {
    return null;
  }

  const timeStr = new Date(telemetry.timestamp).toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit' 
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="relative w-full max-w-xl rounded-3xl bg-[#111827] border-2 border-rose-500 shadow-2xl glow-rose p-6 sm:p-8 text-white overflow-hidden">
        {/* Animated warning header glow */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600 animate-pulse" />

        {/* Icon & Title */}
        <div className="flex items-center space-x-4 mb-5">
          <div className="p-4 rounded-2xl bg-rose-500/20 text-rose-500 ring-2 ring-rose-500 animate-bounce">
            <Flame className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-rose-500 text-white animate-pulse">
                CRITICAL EMERGENCY
              </span>
              <span className="text-xs font-mono text-rose-400">STATUS: DANGER</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white mt-1">
              ⚠️ GAS LEAK DETECTED
            </h2>
          </div>
        </div>

        {/* Warning Message */}
        <p className="text-sm text-slate-300 mb-6 bg-slate-900/60 p-4 rounded-2xl border border-rose-500/30 leading-relaxed">
          Dangerous gas levels have been detected by the simulated monitoring system. Automatic safety actuators have engaged to prevent escalation.
        </p>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
            <div className="text-[10px] uppercase font-bold text-slate-400">Gas Level</div>
            <div className="text-xl font-extrabold text-rose-400 font-mono mt-1">
              {telemetry.gasLevel} <span className="text-xs font-normal">ppm</span>
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
            <div className="text-[10px] uppercase font-bold text-slate-400">Risk Score</div>
            <div className="text-xl font-extrabold text-rose-400 font-mono mt-1">
              {telemetry.riskScore}%
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
            <div className="text-[10px] uppercase font-bold text-slate-400">Detection Time</div>
            <div className="text-sm font-bold text-slate-200 font-mono mt-1">
              {timeStr}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
            <div className="text-[10px] uppercase font-bold text-slate-400">Actuators</div>
            <div className="text-sm font-bold text-amber-400 mt-1">
              ACTIVE
            </div>
          </div>
        </div>

        {/* Automatic Safety Actions Activated */}
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 mb-6">
          <div className="text-xs font-bold uppercase tracking-wider text-rose-400 mb-2 flex items-center space-x-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Autonomous Safety Actions Deployed:</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="flex items-center space-x-2 text-slate-300">
              <Fan className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
              <span>Exhaust Fan: <b>ON</b></span>
            </div>
            <div className="flex items-center space-x-2 text-slate-300">
              <Lock className="w-3.5 h-3.5 text-rose-400" />
              <span>Valve: <b>CLOSED</b></span>
            </div>
            <div className="flex items-center space-x-2 text-slate-300">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>Buzzer: <b>ACTIVE</b></span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={() => acknowledgeEmergency()}
            className="w-full sm:w-auto flex-1 py-3 px-6 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm tracking-wide shadow-lg shadow-rose-900/40 hover:shadow-rose-900/60 flex items-center justify-center space-x-2 transition-all active:scale-95"
          >
            <BellOff className="w-4 h-4" />
            <span>ACKNOWLEDGE ALERT & SILENCE BUZZER</span>
          </button>
          
          <button
            onClick={() => setIsEmergencyAlertOpen(false)}
            className="w-full sm:w-auto py-3 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
          >
            Minimize Notice
          </button>
        </div>
      </div>
    </div>
  );
};
