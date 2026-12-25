import React from 'react';
import { 
  Cpu, 
  Play, 
  Pause, 
  RotateCcw, 
  Flame, 
  TrendingUp, 
  Zap, 
  CheckCircle2, 
  Gauge, 
  Sliders, 
  Clock, 
  Settings2,
  ShieldAlert,
  Info
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { SimulationSpeed } from '../types';

export const SimulationCenter: React.FC = () => {
  const { 
    telemetry, 
    simulateLeak, 
    simulateSpike, 
    simulateSafe, 
    resetSimulation, 
    pauseSimulation, 
    resumeSimulation, 
    setSpeed 
  } = useSimulation();

  const isRunning = telemetry?.simulation.isRunning ?? true;
  const currentSpeed = telemetry?.simulation.speed || 'normal';
  const currentMode = telemetry?.simulation.mode || 'normal';
  const gasLevel = telemetry?.gasLevel || 0;
  const status = telemetry?.status || 'SAFE';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center space-x-2 text-xs font-semibold text-cyan-400 mb-1">
          <Cpu className="w-3.5 h-3.5 animate-pulse" />
          <span>Software Simulation Environment Engine</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          Simulation Control Center
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Execute full control over simulated gas diffusion, trigger realistic leak scenarios, and benchmark autonomous emergency actuator reactions.
        </p>
      </div>

      {/* Main Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Primary Simulation Controllers */}
        <div className="lg:col-span-2 space-y-6">
          {/* Engine Lifecycle Controls */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-base text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-emerald-500" />
              <span>Simulation Engine Lifecycle</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {isRunning ? (
                <button
                  onClick={() => pauseSimulation()}
                  className="py-3.5 px-4 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-500 font-bold text-xs flex items-center justify-center space-x-2 transition active:scale-95"
                >
                  <Pause className="w-4 h-4" />
                  <span>⏸ Pause Simulation</span>
                </button>
              ) : (
                <button
                  onClick={() => resumeSimulation()}
                  className="py-3.5 px-4 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-500 font-bold text-xs flex items-center justify-center space-x-2 transition active:scale-95 shadow-md shadow-emerald-950/20"
                >
                  <Play className="w-4 h-4" />
                  <span>▶ Start Simulation</span>
                </button>
              )}

              <button
                onClick={() => resetSimulation()}
                className="py-3.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center space-x-2 transition active:scale-95 border border-slate-200 dark:border-slate-700"
              >
                <RotateCcw className="w-4 h-4" />
                <span>🔄 Reset Simulation</span>
              </button>

              <button
                onClick={() => simulateSafe()}
                className="py-3.5 px-4 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 font-bold text-xs flex items-center justify-center space-x-2 transition active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>✅ Return to Safe Level</span>
              </button>
            </div>
          </div>

          {/* Scenario Injections (Requirements 15) */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-base text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
              <Flame className="w-4 h-4 text-rose-500" />
              <span>Simulated Scenario Injections</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Scenario 1: Simulate Gas Leak */}
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 text-rose-500 font-bold text-xs">
                    <Flame className="w-4 h-4" />
                    <span>🚨 Simulate Gas Leak</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Escalates progressively (250 → 350 → 480 → 620 → 750 → 900+ ppm) triggering warnings and emergency actuators.
                  </p>
                </div>
                <button
                  onClick={() => simulateLeak()}
                  className="mt-4 w-full py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-extrabold text-xs shadow-md shadow-rose-950/40 transition"
                >
                  Trigger Leak
                </button>
              </div>

              {/* Scenario 2: Gradual Increase */}
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 text-amber-500 font-bold text-xs">
                    <TrendingUp className="w-4 h-4" />
                    <span>📈 Gradual Increase</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Slowly ramps gas concentration step-by-step allowing observation of warning thresholds and AI rate detection.
                  </p>
                </div>
                <button
                  onClick={() => simulateLeak()}
                  className="mt-4 w-full py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-95 text-white font-extrabold text-xs shadow-md shadow-amber-950/40 transition"
                >
                  Ramp Increase
                </button>
              </div>

              {/* Scenario 3: Sudden Gas Spike */}
              <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 text-cyan-400 font-bold text-xs">
                    <Zap className="w-4 h-4" />
                    <span>⚡ Sudden Gas Spike</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Instantaneous surge into danger zone (750–900 ppm) modeling sudden pipeline rupture or valve failure.
                  </p>
                </div>
                <button
                  onClick={() => simulateSpike()}
                  className="mt-4 w-full py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white font-extrabold text-xs shadow-md shadow-cyan-950/40 transition"
                >
                  Trigger Spike
                </button>
              </div>
            </div>
          </div>

          {/* Simulation Speed Controls (Requirement 16) */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-emerald-500" />
              <span>Simulation Clock Rate & Speed</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Control the temporal frequency at which the simulator produces telemetry readings
            </p>

            <div className="grid grid-cols-3 gap-3">
              {(['slow', 'normal', 'fast'] as SimulationSpeed[]).map(speed => (
                <button
                  key={speed}
                  onClick={() => setSpeed(speed)}
                  className={`py-3 px-4 rounded-2xl text-xs font-bold uppercase tracking-wider border transition-all ${
                    currentSpeed === speed
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-extrabold">{speed}</div>
                  <div className="text-[10px] font-normal lowercase text-slate-400 mt-0.5">
                    {speed === 'slow' ? '3.0s tick' : speed === 'normal' ? '1.5s tick' : '0.6s tick'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Column: Active Environment Telemetry & Parameters */}
        <div className="space-y-6">
          {/* Current State Gauge Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4">
              Environment Telemetry
            </h3>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-500">Live Reading</span>
                <div className="text-3xl font-black font-mono mt-1 text-slate-900 dark:text-white">
                  {gasLevel} <span className="text-xs font-normal text-slate-400">ppm</span>
                </div>
                <div className="mt-2 text-xs font-semibold">
                  <span className={status === 'DANGER' ? 'text-rose-500' : status === 'WARNING' ? 'text-amber-500' : 'text-emerald-500'}>
                    ● {status} STATUS
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-2 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Simulation Mode:</span>
                  <span className="font-bold text-emerald-400 uppercase">{currentMode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Tick Speed:</span>
                  <span className="font-bold text-slate-300 uppercase">{currentSpeed}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Total Samples:</span>
                  <span className="font-bold text-slate-300">{telemetry?.simulation.totalReadingsGenerated || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Alert Cooldown:</span>
                  <span className="font-bold text-slate-300">
                    {telemetry?.simulation.cooldownRemaining ? `${telemetry.simulation.cooldownRemaining}s` : 'Ready'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-slate-300 flex items-start space-x-2.5">
                <Info className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <p className="leading-relaxed text-[11px]">
                  All values are generated purely in software via stochastic differential simulation. No physical hardware components or electrical circuits are engaged.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
