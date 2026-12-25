import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  ZapOff, 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Activity, 
  RotateCcw, 
  Clock, 
  CheckCircle2, 
  Sliders,
  Flame,
  Radio
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { api } from '../services/api';
import { ElectricalSafetyEvent } from '../types';

export const ElectricalSafety: React.FC = () => {
  const { telemetry, setMainPower } = useSimulation();
  const [events, setEvents] = useState<ElectricalSafetyEvent[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const mainPower = telemetry?.actuators?.mainPower || 'ON';
  const isPowerOn = mainPower === 'ON';
  const gasPpm = telemetry?.gasLevel || 0;
  const isExtreme = gasPpm >= 900;

  const loadEvents = async () => {
    try {
      const data = await api.getElectricalSafetyEvents();
      setEvents(data);
    } catch (e) {}
  };

  useEffect(() => {
    loadEvents();
    const interval = setInterval(loadEvents, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleTogglePower = async () => {
    setIsLoading(true);
    const nextStatus = isPowerOn ? 'OFF' : 'ON';
    const reason = isPowerOn ? 'Manual operator disconnect' : 'Manual operator restore';
    await setMainPower(nextStatus, reason);
    await loadEvents();
    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-[#111827] to-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-white">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-400 mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Facility Power Management • Module 1</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Electrical Safety & Main Power Control
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Simulated software isolation preventing spark-induced explosions during catastrophic gas leaks or room fires.
          </p>
        </div>

        {/* Master Power Control Button */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handleTogglePower}
            disabled={isLoading}
            className={`py-3.5 px-6 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl transition-all active:scale-95 flex items-center space-x-2 ${
              isPowerOn
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/50'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/50'
            }`}
          >
            {isPowerOn ? (
              <>
                <ZapOff className="w-4 h-4" />
                <span>Disconnect Main Power</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                <span>Restore Main Power</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* 1. Main Breaker Status */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Main Breaker</span>
            {isPowerOn ? <Zap className="w-4 h-4 text-emerald-500" /> : <ZapOff className="w-4 h-4 text-rose-500" />}
          </div>
          <div className="mt-3">
            <div className={`text-2xl font-black font-mono tracking-tight ${isPowerOn ? 'text-emerald-500' : 'text-rose-500 animate-pulse'}`}>
              POWER {mainPower}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {isPowerOn ? 'Energized 230V AC' : 'Isolated / Safely Cut'}
            </div>
          </div>
        </div>

        {/* 2. Extreme Gas Trigger */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Gas Concentration</span>
            <Flame className={`w-4 h-4 ${isExtreme ? 'text-rose-500 animate-bounce' : 'text-emerald-500'}`} />
          </div>
          <div className="mt-3">
            <div className={`text-2xl font-black font-mono tracking-tight ${isExtreme ? 'text-rose-500' : 'text-slate-900 dark:text-white'}`}>
              {gasPpm} <span className="text-xs font-normal">PPM</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {isExtreme ? '900+ PPM Extreme Leak!' : 'Auto-cutoff threshold: 900'}
            </div>
          </div>
        </div>

        {/* 3. Voltage Telemetry */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Grid Line Voltage</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {isPowerOn ? '230.4 V' : '0.0 V'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {isPowerOn ? '50.0 Hz Nominal Frequency' : 'De-energized Circuit'}
            </div>
          </div>
        </div>

        {/* 4. Safety Interlock Mode */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider">
            <span>Interlock Protocol</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3">
            <div className={`text-xl font-black tracking-tight ${
              telemetry?.actuators?.safetyMode === 'ACTIVE' ? 'text-rose-500 animate-pulse' : 'text-emerald-500'
            }`}>
              {telemetry?.actuators?.safetyMode === 'ACTIVE' ? 'ACTIVE DEFENSE' : 'NORMAL STANDBY'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Automated Safety Actuation
            </div>
          </div>
        </div>
      </div>

      {/* Safety Advisory Banner */}
      <div className="p-5 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-start space-x-3 text-amber-300 text-xs leading-relaxed">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-extrabold text-amber-400 uppercase tracking-wider block mb-1">
            Spark Ignition Safety Directive (LPG / Methane Environment)
          </span>
          <p>
            When LPG concentration approaches the Lower Explosive Limit (LEL ~1.8% to 9.5% in air, equivalent to severe ppm readings),
            flipping traditional light switches, unplugging equipment, or operating physical contactors creates arc flashes capable of vapor detonation.
            In SmartGas AI, the main electrical power status is automatically commanded OFF when gas reaches <b>900+ PPM</b> or when any room fire is confirmed.
          </p>
        </div>
      </div>

      {/* Electrical Events Audit Trail */}
      <div className="rounded-3xl p-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center space-x-2">
              <Clock className="w-4 h-4 text-emerald-500" />
              <span>Electrical Safety Audit Trail (SQLite: electrical_safety_events)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Persistent log of all power switch actions, auto-cutoffs, and emergency isolations
            </p>
          </div>
          <button
            onClick={loadEvents}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                <th className="pb-3 px-3">ID</th>
                <th className="pb-3 px-3">Timestamp</th>
                <th className="pb-3 px-3">Event Type</th>
                <th className="pb-3 px-3">Power Status</th>
                <th className="pb-3 px-3">Trigger Reason</th>
                <th className="pb-3 px-3">PPM Level</th>
                <th className="pb-3 px-3">Zone / Room</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-[11px]">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    No electrical cutoff events recorded yet.
                  </td>
                </tr>
              ) : (
                events.map(ev => (
                  <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    <td className="py-3 px-3 text-slate-400">#{ev.id}</td>
                    <td className="py-3 px-3 text-slate-400">
                      {new Date(ev.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-sans font-bold text-slate-200">
                      {ev.eventType}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        ev.powerStatus === 'ON' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        {ev.powerStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-sans text-slate-300">
                      {ev.triggerReason}
                    </td>
                    <td className="py-3 px-3 text-amber-400">
                      {ev.ppmLevel ? `${ev.ppmLevel} PPM` : '--'}
                    </td>
                    <td className="py-3 px-3 font-sans text-slate-400">
                      {ev.roomName || 'Main Breaker'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
