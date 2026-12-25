import React from 'react';
import { 
  Sparkles, 
  TrendingDown, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Fuel, 
  BarChart3, 
  Activity, 
  Radio, 
  ArrowUpRight 
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';

export const ConsumptionAnalytics: React.FC<{ onNavigate?: (tab: string) => void }> = ({ onNavigate }) => {
  const { telemetry, openBookingModal } = useSimulation();

  const lpg = telemetry?.lpg || {
    currentPercentage: 75,
    capacityKg: 14.2,
    remainingKg: 10.65,
    estimatedRemainingDays: 30,
    dailyConsumptionPct: 2.5,
    weeklyConsumptionPct: 17.5,
    monthlyConsumptionPct: 75.0,
    status: 'NORMAL' as const,
    predictedEmptyDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    isSimulating: false
  };

  const emptyDateFormatted = new Date(lpg.predictedEmptyDate).toLocaleDateString([], { 
    weekday: 'short', 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });

  // Generate simulated 14-day projection curve based on current percentage and 2.5% daily rate
  const projectionData = Array.from({ length: 15 }, (_, i) => {
    const dayDate = new Date(Date.now() + i * 24 * 3600 * 1000);
    const projectedPct = Math.max(0, Math.round(lpg.currentPercentage - i * (lpg.dailyConsumptionPct || 2.5)));
    return {
      day: i === 0 ? 'Today' : `+${i}d`,
      projectedLevel: projectedPct,
      thresholdReserve: 25,
      criticalReserve: 10
    };
  });

  // Simulated day-of-week consumption profile
  const dayOfWeekProfile = [
    { day: 'Mon', consumption: 2.3, peakHours: '7am & 8pm' },
    { day: 'Tue', consumption: 2.1, peakHours: '8am & 8pm' },
    { day: 'Wed', consumption: 2.4, peakHours: '7am & 9pm' },
    { day: 'Thu', consumption: 2.2, peakHours: '8am & 8pm' },
    { day: 'Fri', consumption: 2.7, peakHours: '7am & 9pm' },
    { day: 'Sat', consumption: 3.4, peakHours: '10am, 2pm & 8pm' },
    { day: 'Sun', consumption: 3.8, peakHours: '9am, 1pm & 8pm' }
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-[#111827] to-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-white">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-cyan-400 mb-1">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Local AI Predictive Engine • Module 6</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            AI LPG Consumption Prediction & Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Autonomous rule-based forecasting calculating cylinder depletion horizons, optimal refill windows, and weekend cooking load variance.
          </p>
        </div>

        <button
          onClick={() => openBookingModal()}
          className="py-3 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-emerald-950/40 transition active:scale-95 flex items-center space-x-2"
        >
          <span>Schedule Refill</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Main AI Prediction Spotlight Card (Module 6) */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-cyan-950/50 via-[#111827] to-slate-900 border-2 border-cyan-500/40 shadow-xl glow-cyan text-white relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                <span>LOCAL AI PREDICTION ENGINE</span>
              </span>
              <span className="text-xs font-mono text-slate-400">Zero Cloud API Required</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
              Your LPG cylinder may become empty in approximately{' '}
              <span className="text-cyan-400 underline decoration-cyan-500/50 underline-offset-4 font-mono">
                {lpg.estimatedRemainingDays} Days
              </span>
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Based on historical telemetry of <b>{lpg.dailyConsumptionPct}% average daily consumption</b> and current residual capacity of <b>{lpg.currentPercentage}% ({lpg.remainingKg} kg)</b>, your projected exhaustion milestone is <b>{emptyDateFormatted}</b>.
            </p>
          </div>

          {/* Big Stat Box */}
          <div className="p-5 rounded-2xl bg-black/40 border border-cyan-500/30 text-center shrink-0 min-w-[200px]">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Predicted Empty Date
            </span>
            <div className="text-xl font-black text-cyan-300 font-mono mt-1">
              {emptyDateFormatted}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
              Confidence Score: <b className="text-emerald-400">94.8%</b>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Daily Burn Rate</span>
            <Activity className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              ~{lpg.dailyConsumptionPct}% <span className="text-xs font-normal text-slate-400">/day</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Equivalent to ~0.35 kg/day
            </div>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Weekend Surge Factor</span>
            <TrendingDown className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black font-mono tracking-tight text-slate-900 dark:text-white">
              +48% <span className="text-xs font-normal text-slate-400">Sat-Sun</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Higher meal preparation frequency
            </div>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Suggested Booking Window</span>
            <Calendar className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3">
            <div className="text-lg font-black tracking-tight text-emerald-500">
              {lpg.estimatedRemainingDays <= 7 ? 'ORDER NOW' : `${Math.max(1, lpg.estimatedRemainingDays - 6)} Days Left`}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Allows 48h distributor delivery window
            </div>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Efficiency Rating</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black tracking-tight text-emerald-500">
              OPTIMAL (A+)
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Zero uncombusted line losses
            </div>
          </div>
        </div>
      </div>

      {/* 2 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Projected 14-Day Fuel Depletion Curve */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-2">
              <TrendingDown className="w-4 h-4 text-cyan-400" />
              <span>Projected 14-Day Fuel Depletion Forecast</span>
            </h3>
            <p className="text-xs text-slate-500">
              Simulated forward trajectory showing 25% warning and 10% critical thresholds
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={projectionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} unit="%" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderRadius: '12px', 
                    border: '1px solid #334155',
                    color: '#f8fafc',
                    fontSize: '11px'
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="projectedLevel" 
                  name="Projected Fuel (%)" 
                  stroke="#06b6d4" 
                  strokeWidth={2.5} 
                  dot={{ r: 3, fill: '#06b6d4' }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="thresholdReserve" 
                  name="25% Refill Threshold" 
                  stroke="#f59e0b" 
                  strokeDasharray="4 4" 
                  strokeWidth={1.5} 
                  dot={false} 
                />
                <Line 
                  type="monotone" 
                  dataKey="criticalReserve" 
                  name="10% Critical Threshold" 
                  stroke="#ef4444" 
                  strokeDasharray="4 4" 
                  strokeWidth={1.5} 
                  dot={false} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Daily Burn Profile by Day of Week */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-emerald-500" />
              <span>Weekly Meal Profile (Day-of-Week Consumption %)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Weekend spikes indicate heightened breakfast and lunch cooking demand
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dayOfWeekProfile}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} unit="%" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#0f172a', 
                    borderRadius: '12px', 
                    border: '1px solid #334155',
                    color: '#f8fafc',
                    fontSize: '11px'
                  }} 
                />
                <Bar 
                  dataKey="consumption" 
                  name="Daily Burn (%)" 
                  fill="#10b981" 
                  radius={[6, 6, 0, 0]} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
