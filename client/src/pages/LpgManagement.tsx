import React, { useState, useEffect } from 'react';
import { 
  Fuel, 
  Calendar, 
  TrendingDown, 
  Play, 
  Pause, 
  RotateCcw, 
  ShoppingCart, 
  Sparkles, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Sliders, 
  Radio 
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../services/api';

export const LpgManagement: React.FC<{ onNavigate?: (tab: string) => void }> = ({ onNavigate }) => {
  const { telemetry, setLpgLevel, startLpgSim, pauseLpgSim, resetLpg, openBookingModal } = useSimulation();

  const lpg = telemetry?.lpg || {
    currentPercentage: 75,
    capacityKg: 14.2,
    remainingKg: 10.65,
    estimatedRemainingDays: 30,
    dailyConsumptionPct: 2.5,
    weeklyConsumptionPct: 17.5,
    monthlyConsumptionPct: 75.0,
    status: 'NORMAL' as const,
    predictedEmptyDate: new Date().toISOString(),
    isSimulating: false
  };

  const [sliderPct, setSliderPct] = useState<number>(lpg.currentPercentage);
  const [consumptionHistory, setConsumptionHistory] = useState<any[]>([]);

  useEffect(() => {
    setSliderPct(lpg.currentPercentage);
  }, [lpg.currentPercentage]);

  const loadHistory = async () => {
    try {
      const data = await api.getFuelConsumptionHistory();
      if (Array.isArray(data) && data.length > 0) {
        const formatted = data.map(item => ({
          time: new Date(item.recordedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }),
          percentage: item.percentage,
          weight: item.gasWeightKg
        })).reverse();
        setConsumptionHistory(formatted);
      } else {
        // Fallback realistic sequence for presentation
        setConsumptionHistory([
          { time: 'Day -6', percentage: 95, weight: 13.49 },
          { time: 'Day -5', percentage: 92, weight: 13.06 },
          { time: 'Day -4', percentage: 88, weight: 12.50 },
          { time: 'Day -3', percentage: 85, weight: 12.07 },
          { time: 'Day -2', percentage: 81, weight: 11.50 },
          { time: 'Day -1', percentage: 78, weight: 11.08 },
          { time: 'Today', percentage: lpg.currentPercentage, weight: lpg.remainingKg }
        ]);
      }
    } catch (e) {}
  };

  useEffect(() => {
    loadHistory();
  }, [lpg.currentPercentage]);

  const isLow = lpg.currentPercentage <= 25 && lpg.currentPercentage > 10;
  const isCritical = lpg.currentPercentage <= 10 && lpg.currentPercentage > 0;
  const isEmpty = lpg.currentPercentage === 0;

  const statusColor = isCritical || isEmpty
    ? 'text-rose-500 bg-rose-500/10 border-rose-500/30'
    : isLow
      ? 'text-amber-500 bg-amber-500/10 border-amber-500/30'
      : lpg.status === 'MEDIUM'
        ? 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30'
        : 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30';

  const sequence = [100, 90, 75, 60, 45, 30, 25, 15, 5];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-[#111827] to-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-white">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-400 mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Digital Fuel Telemetry • Module 3 & 4</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            LPG Cylinder Fuel Level & Refill Advisory
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Real-time simulated residual fuel tracking, smart reserve notifications, and rule-based refill recommendations.
          </p>
        </div>

        {/* Quick Action Button to Book */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => openBookingModal()}
            className="py-3 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs tracking-wider uppercase shadow-xl shadow-emerald-950/40 transition active:scale-95 flex items-center space-x-2"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Book LPG Refill</span>
          </button>
        </div>
      </div>

      {/* Refill Advisory Alert Banner (Module 4) */}
      {(isLow || isCritical) && (
        <div className={`p-5 rounded-3xl border shadow-lg flex flex-col md:flex-row items-center justify-between gap-4 animate-in fade-in ${
          isCritical 
            ? 'bg-rose-500/15 border-rose-500/40 text-rose-300' 
            : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
        }`}>
          <div className="flex items-center space-x-4">
            <div className={`p-3 rounded-2xl ${isCritical ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'}`}>
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="font-extrabold text-xs uppercase tracking-wider block">
                {isCritical ? 'CRITICAL LPG LEVEL! (<=10%)' : 'LOW LPG LEVEL DETECTED! (<=25%)'}
              </span>
              <p className="text-sm text-slate-200 mt-0.5 font-medium">
                Your cylinder has only <b>{lpg.currentPercentage}%</b> ({lpg.remainingKg} kg) gas remaining.
                Estimated remaining days: <b>{lpg.estimatedRemainingDays} Days</b>.
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Recommended Action: Book your LPG refill now to prevent kitchen gas disruption.
              </p>
            </div>
          </div>

          <button
            onClick={() => openBookingModal()}
            className="py-3 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-md transition active:scale-95 shrink-0 flex items-center space-x-2"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>BOOK LPG REFILL NOW</span>
          </button>
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Fuel Level */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Current Fuel Level</span>
            <Fuel className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {lpg.currentPercentage}<span className="text-base font-semibold text-slate-400">%</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Remaining: <b>{lpg.remainingKg} kg</b> of {lpg.capacityKg} kg
            </div>
          </div>
        </div>

        {/* 2. Fuel Status */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Fuel Reserve Status</span>
            <span className={`px-2 py-0.5 rounded-lg text-xs font-black uppercase ${statusColor}`}>
              {lpg.status}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
              {isCritical ? 'Critical Refill' : isLow ? 'Low Reserve' : 'Normal Operation'}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Threshold: 25% Warning • 10% Critical
            </div>
          </div>
        </div>

        {/* 3. Estimated Days */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Estimated Remaining</span>
            <Calendar className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {lpg.estimatedRemainingDays} <span className="text-sm font-semibold text-slate-400">Days</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Avg daily burn rate: ~{lpg.dailyConsumptionPct}%
            </div>
          </div>
        </div>

        {/* 4. Monthly Burn Rate */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Monthly Consumption</span>
            <TrendingDown className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              {lpg.monthlyConsumptionPct}<span className="text-base font-semibold text-slate-400">%</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Weekly estimated: ~{lpg.weeklyConsumptionPct}%
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Cylinder Visualization + Simulation Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Animated Cylinder Visualization (Module 3) */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center justify-between">
          <div className="w-full text-center pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Simulated LPG Cylinder (14.2 kg)
            </h3>
            <p className="text-[11px] text-slate-500">Continuous Liquid Level Visualization</p>
          </div>

          {/* SVG/CSS Realistic LPG Cylinder */}
          <div className="relative my-6 w-36 h-64 flex flex-col items-center justify-end">
            {/* Top Collar / Shroud Handle */}
            <div className="w-20 h-8 rounded-t-xl border-4 border-red-700 bg-red-800/80 flex items-center justify-center relative shadow-md">
              {/* Brass Valve */}
              <div className="w-5 h-4 bg-amber-400 rounded-sm border border-amber-600 shadow-sm" />
              {/* Side handle cutouts */}
              <div className="absolute left-1.5 w-3 h-3 rounded-full bg-slate-900" />
              <div className="absolute right-1.5 w-3 h-3 rounded-full bg-slate-900" />
            </div>

            {/* Cylinder Neck */}
            <div className="w-12 h-3 bg-red-700 border-x-2 border-red-900" />

            {/* Main Cylinder Body */}
            <div className="w-36 h-48 rounded-2xl bg-gradient-to-b from-red-600 via-red-700 to-red-800 border-4 border-red-900 relative overflow-hidden shadow-2xl flex flex-col justify-end">
              {/* Liquid Gas Level inside cylinder */}
              <div 
                className={`w-full transition-all duration-700 relative overflow-hidden ${
                  isCritical 
                    ? 'bg-gradient-to-t from-rose-600 to-amber-500' 
                    : isLow 
                      ? 'bg-gradient-to-t from-amber-600 to-amber-400' 
                      : 'bg-gradient-to-t from-cyan-600 to-emerald-400'
                }`}
                style={{ height: `${lpg.currentPercentage}%` }}
              >
                {/* Surface bubble animation */}
                <div className="absolute top-0 left-0 right-0 h-2 bg-white/40 animate-pulse" />
                <div className="w-full h-full opacity-20 flex justify-around">
                  <span className="w-1 h-1 bg-white rounded-full animate-ping" />
                  <span className="w-1 h-1 bg-white rounded-full animate-ping delay-200" />
                  <span className="w-1 h-1 bg-white rounded-full animate-ping delay-500" />
                </div>
              </div>

              {/* Cylinder Front Label Badge */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-sm border border-white/20 text-center">
                  <div className="text-xs font-black text-white font-mono tracking-tight">
                    {lpg.currentPercentage}%
                  </div>
                  <div className="text-[9px] text-slate-300 font-bold uppercase">
                    {lpg.remainingKg} KG
                  </div>
                </div>
              </div>
            </div>

            {/* Cylinder Base Stand */}
            <div className="w-28 h-4 rounded-b-xl border-x-4 border-b-4 border-red-950 bg-red-900" />
          </div>

          <div className="w-full text-center text-xs text-slate-500 pt-3 border-t border-slate-100 dark:border-slate-800">
            Standard Domestic Refill: <b>14.2 kg Net Wt.</b>
          </div>
        </div>

        {/* Simulation Controls Panel (Module 3) */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-emerald-500" />
              <span>Fuel Consumption Simulation Controls</span>
            </h3>
            <p className="text-xs text-slate-500">
              Simulate step-by-step residential gas burn sequence (100% → 90% → 75% → 60% → 45% → 30% → 25% → 15% → 5%)
            </p>
          </div>

          {/* Sequence Step Buttons */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Preset Sequence Values:
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
              {sequence.map(val => (
                <button
                  key={val}
                  onClick={() => setLpgLevel(val)}
                  className={`py-2 px-1 rounded-xl text-xs font-mono font-bold transition-all ${
                    lpg.currentPercentage === val
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {val}%
                </button>
              ))}
            </div>
          </div>

          {/* Manual Percentage Slider */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-slate-600 dark:text-slate-300">Manual Level Adjustment:</span>
              <span className="font-mono font-bold text-emerald-500">{sliderPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderPct}
              onChange={e => {
                const val = Number(e.target.value);
                setSliderPct(val);
                setLpgLevel(val);
              }}
              className="w-full accent-emerald-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>0% (Empty)</span>
              <span>10% (Critical)</span>
              <span>25% (Refill Warning)</span>
              <span>50% (Medium)</span>
              <span>100% (Full)</span>
            </div>
          </div>

          {/* Simulation Loop Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {lpg.isSimulating ? (
              <button
                onClick={() => pauseLpgSim()}
                className="py-3 px-5 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-md transition active:scale-95 flex items-center space-x-2"
              >
                <Pause className="w-4 h-4" />
                <span>Pause Simulation</span>
              </button>
            ) : (
              <button
                onClick={() => startLpgSim()}
                className="py-3 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider shadow-md transition active:scale-95 flex items-center space-x-2"
              >
                <Play className="w-4 h-4" />
                <span>Start Consumption Simulation</span>
              </button>
            )}

            <button
              onClick={() => resetLpg()}
              className="py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition active:scale-95 flex items-center space-x-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to 100%</span>
            </button>
          </div>

          {/* Consumption History Mini Chart */}
          <div className="pt-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Recent Consumption Telemetry (SQLite: fuel_consumption)
            </span>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={consumptionHistory}>
                  <defs>
                    <linearGradient id="lpgGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} unit="%" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#0f172a', 
                      borderRadius: '10px', 
                      border: '1px solid #334155',
                      color: '#f8fafc',
                      fontSize: '11px'
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="percentage" 
                    name="LPG Level (%)" 
                    stroke="#10b981" 
                    strokeWidth={2} 
                    fill="url(#lpgGrad)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
