import React from 'react';
import { 
  Sparkles, 
  BrainCircuit, 
  ShieldCheck, 
  AlertTriangle, 
  TrendingUp, 
  Zap, 
  CheckCircle2, 
  Info, 
  Activity, 
  Clock, 
  Target,
  FileText
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';

export const AIAnalysis: React.FC = () => {
  const { telemetry } = useSimulation();

  const ai = telemetry?.aiAnalysis || {
    safetyScore: 18,
    riskLevel: 'LOW RISK',
    detectedPattern: 'Normal Pattern',
    rateOfChange: 0,
    confidence: 94,
    explanation: 'Atmospheric gas concentrations are stable within baseline safety parameters.',
    recommendations: ['Maintain regular ventilation', 'Ensure IoT sensor nodes remain online'],
    estimatedTimeToThreshold: null,
    timestamp: new Date().toISOString()
  };

  const score = ai.safetyScore;
  const isCritical = ai.riskLevel === 'CRITICAL';
  const isHigh = ai.riskLevel === 'HIGH RISK';
  const isMedium = ai.riskLevel === 'MEDIUM RISK';

  const riskBadgeColor = isCritical
    ? 'bg-rose-500 text-white animate-pulse'
    : isHigh
      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
      : isMedium
        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';

  const scoreColor = isCritical
    ? 'text-rose-500'
    : isHigh
      ? 'text-rose-400'
      : isMedium
        ? 'text-amber-400'
        : 'text-emerald-400';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center space-x-2 text-xs font-semibold text-cyan-400 mb-1">
          <BrainCircuit className="w-3.5 h-3.5 animate-pulse" />
          <span>Autonomous Intelligent Rule Engine (Zero External APIs)</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          AI Gas Safety Analysis & Predictive Intelligence
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Real-time continuous evaluation of rate-of-increase velocity, sudden spike differentials, and recurring hazard classifications.
        </p>
      </div>

      {/* Primary Intelligence Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: AI Safety Score Radial Gauge Card */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between items-center text-center">
          <div className="w-full flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">AI Safety Score</span>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
              0 - 100 Scale
            </span>
          </div>

          <div className="my-6 relative flex items-center justify-center">
            {/* Circular Gauge Graphic */}
            <div className="w-44 h-44 rounded-full border-8 border-slate-100 dark:border-slate-800/80 flex items-center justify-center relative shadow-inner">
              {/* Outer decorative ring */}
              <div 
                className={`absolute inset-0 rounded-full border-8 border-transparent transition-all duration-700 ${
                  isCritical ? 'border-t-rose-500 border-r-rose-500 animate-spin-slow' :
                  isHigh ? 'border-t-rose-400 border-r-rose-400' :
                  isMedium ? 'border-t-amber-400 border-r-amber-400' :
                  'border-t-emerald-400 border-r-emerald-400'
                }`}
              />
              <div className="text-center">
                <div className={`text-5xl font-black font-mono tracking-tight ${scoreColor}`}>
                  {score}
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">
                  / 100 RISK
                </div>
              </div>
            </div>
          </div>

          {/* Risk Level Badge */}
          <div className="w-full">
            <div className={`w-full py-2 px-4 rounded-xl text-xs font-black uppercase tracking-wider text-center ${riskBadgeColor}`}>
              {ai.riskLevel}
            </div>

            {/* Score Ranges Legend */}
            <div className="grid grid-cols-4 gap-1.5 mt-4 text-[10px] text-center font-mono">
              <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-emerald-500 font-bold">0–30</div>
                <div className="text-slate-500 text-[9px]">LOW</div>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-amber-500 font-bold">31–60</div>
                <div className="text-slate-500 text-[9px]">MED</div>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-rose-400 font-bold">61–80</div>
                <div className="text-slate-500 text-[9px]">HIGH</div>
              </div>
              <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-rose-500 font-bold">81–100</div>
                <div className="text-slate-500 text-[9px]">CRIT</div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle & Right 2 Columns: Pattern & Diagnostic Reasoning */}
        <div className="lg:col-span-2 space-y-6">
          {/* Detected Pattern & Confidence */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Target className="w-4 h-4 text-cyan-400" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Pattern Recognition Engine</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">Confidence: {ai.confidence}%</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Detected Pattern</span>
                <div className="text-lg font-black text-slate-900 dark:text-white mt-1 flex items-center space-x-2">
                  <span>{ai.detectedPattern}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Derived from temporal derivative (d[ppm]/dt) and rolling variance.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rate of Escalation</span>
                <div className="text-lg font-black font-mono text-cyan-400 mt-1">
                  {ai.rateOfChange ? `+${ai.rateOfChange}` : '0.0'} ppm/tick
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {ai.estimatedTimeToThreshold 
                    ? `Estimated danger breach: ${ai.estimatedTimeToThreshold}`
                    : 'Stable gradient; no danger threshold projection.'}
                </p>
              </div>
            </div>
          </div>

          {/* AI Explanation Box */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center space-x-2 mb-3">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">AI Natural Language Explanation</h3>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <p className="text-slate-800 dark:text-slate-200 text-sm leading-relaxed font-medium">
                "{ai.explanation}"
              </p>
            </div>
          </div>

          {/* AI Safety Recommendations Box */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center space-x-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Prescribed Safety Recommendations</h3>
            </div>
            <div className="space-y-2">
              {ai.recommendations.map((rec, idx) => (
                <div 
                  key={idx} 
                  className="flex items-start space-x-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs"
                >
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center font-bold text-[11px] mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="text-slate-700 dark:text-slate-300 font-medium leading-relaxed">
                    {rec}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Advisory Disclaimer Notice (Requirement 14 & 31) */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-400 flex items-center space-x-3">
        <Info className="w-4 h-4 flex-shrink-0" />
        <span className="font-semibold">
          AI analysis is advisory and does not replace certified gas safety equipment.
        </span>
      </div>
    </div>
  );
};
