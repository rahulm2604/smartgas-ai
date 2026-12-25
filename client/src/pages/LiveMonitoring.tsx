import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Play, 
  Pause, 
  Flame, 
  RotateCcw, 
  ShieldCheck, 
  Clock, 
  Filter, 
  Gauge, 
  CheckCircle2, 
  AlertTriangle,
  Zap,
  TrendingUp,
  RefreshCw,
  FileText
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { SensorReading } from '../types';
import { exportTelemetryToPDF } from '../services/pdfReport';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  ReferenceLine,
  Legend
} from 'recharts';

export const LiveMonitoring: React.FC = () => {
  const { 
    telemetry, 
    history, 
    simulateLeak, 
    simulateSpike, 
    simulateSafe, 
    resetSimulation, 
    pauseSimulation, 
    resumeSimulation 
  } = useSimulation();

  const { user } = useAuth();
  const [timeRange, setTimeRange] = useState<'5m' | '15m' | '1h' | '24h'>('15m');
  const [historicalReadings, setHistoricalReadings] = useState<SensorReading[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [isExportingPDF, setIsExportingPDF] = useState<boolean>(false);

  // Fetch readings when range changes
  const fetchHistoricalData = async (range: string) => {
    setIsLoadingHistory(true);
    try {
      const data = await api.getReadings(range, range === '24h' ? 120 : 60);
      setHistoricalReadings(data);
    } catch (e) {
      console.error('Failed to fetch historical readings:', e);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistoricalData(timeRange);
  }, [timeRange]);

  // Merge live rolling history with historical points when on 5m or 15m
  const chartData = timeRange === '5m' || timeRange === '15m' 
    ? (history.length > 5 ? history : historicalReadings.map(r => ({
        time: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        gasLevel: r.gasLevel,
        status: r.status,
        risk: r.risk
      })))
    : historicalReadings.map(r => ({
        time: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        gasLevel: r.gasLevel,
        status: r.status,
        risk: r.risk
      }));

  const gasLevel = telemetry?.gasLevel || 0;
  const status = telemetry?.status || 'SAFE';
  const isRunning = telemetry?.simulation.isRunning ?? true;

  const warningThreshold = 300;
  const dangerThreshold = 600;

  return (
    <div className="space-y-6">
      {/* Top Banner & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-500 mb-1">
            <Activity className="w-3.5 h-3.5 animate-pulse" />
            <span>High-Frequency Telemetry Feed</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Live Gas Monitoring & Dynamic Waveform
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Continuous real-time trace across simulated threshold boundaries (Safe &lt; 300 ppm, Warning 300–600 ppm, Danger &gt; 600 ppm)
          </p>
        </div>

        {/* Simulation Action Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {isRunning ? (
            <button
              onClick={() => pauseSimulation()}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center space-x-1.5"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause Feed</span>
            </button>
          ) : (
            <button
              onClick={() => resumeSimulation()}
              className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center space-x-1.5 shadow-md shadow-emerald-900/30"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Resume Feed</span>
            </button>
          )}

          <button
            onClick={() => simulateLeak()}
            className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center space-x-1.5 shadow-md shadow-rose-900/30 active:scale-95"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Simulate Leak</span>
          </button>

          <button
            onClick={() => simulateSpike()}
            className="py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition flex items-center space-x-1.5 shadow-md shadow-amber-900/30"
            title="Instant Sudden Spike"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Spike</span>
          </button>

          <button
            onClick={() => simulateSafe()}
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-500 text-xs font-bold transition"
            title="Clear Leak / Return to Safe"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>

          <button
            onClick={() => resetSimulation()}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 transition"
            title="Reset Simulation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Current PPM</span>
          <div className="text-2xl font-black font-mono mt-1 text-slate-900 dark:text-white">
            {gasLevel} <span className="text-xs font-normal text-slate-400">ppm</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Safety Status</span>
          <div className="mt-1">
            <span className={`px-2.5 py-0.5 rounded-lg text-xs font-black uppercase ${
              status === 'DANGER' ? 'bg-rose-500 text-white animate-pulse' : status === 'WARNING' ? 'bg-amber-500 text-black' : 'bg-emerald-500 text-white'
            }`}>
              {status}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Risk Score</span>
          <div className="text-2xl font-black font-mono mt-1 text-slate-900 dark:text-white">
            {telemetry?.riskScore || 0}%
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Rate of Change</span>
          <div className="text-2xl font-black font-mono mt-1 text-cyan-400">
            {telemetry?.aiAnalysis.rateOfChange ? `+${telemetry.aiAnalysis.rateOfChange}` : '0'} <span className="text-xs text-slate-400 font-normal">ppm/s</span>
          </div>
        </div>
      </div>

      {/* Main Interactive Graph (Requirement 11) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        {/* Header & Time Range Selectors */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-6 border-b border-slate-100 dark:border-slate-800 gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              <span>Real-Time Gas Concentration Graph</span>
            </h3>
            <p className="text-xs text-slate-500">
              Interactive timeline visualizer with danger threshold crossing indicators
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            {/* Time range selector buttons */}
            <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
              {(['5m', '15m', '1h', '24h'] as const).map(range => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    timeRange === range
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {range === '5m' ? '5M' : range === '15m' ? '15M' : range === '1h' ? '1H' : '24H'}
                </button>
              ))}
            </div>

            {/* Export PDF Button */}
            <button
              type="button"
              disabled={isExportingPDF}
              onClick={() => {
                setIsExportingPDF(true);
                try {
                  exportTelemetryToPDF(historicalReadings, user);
                } finally {
                  setTimeout(() => setIsExportingPDF(false), 800);
                }
              }}
              className="py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center space-x-1.5 shadow-sm active:scale-95 cursor-pointer"
              title="Export Telemetry Log as PDF Document"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-500" />
              <span>{isExportingPDF ? 'Generating...' : 'Export PDF'}</span>
            </button>
          </div>
        </div>

        {/* Recharts Interactive Line Chart */}
        <div className="h-80 sm:h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} domain={[0, 'dataMax + 100']} unit=" ppm" />
              
              {/* Threshold Reference Lines */}
              <ReferenceLine 
                y={warningThreshold} 
                stroke="#f59e0b" 
                strokeDasharray="4 4" 
                strokeWidth={1.5}
                label={{ value: 'WARNING (300 ppm)', fill: '#f59e0b', fontSize: 11, position: 'insideTopLeft' }} 
              />
              <ReferenceLine 
                y={dangerThreshold} 
                stroke="#ef4444" 
                strokeDasharray="4 4" 
                strokeWidth={2}
                label={{ value: 'DANGER (600 ppm)', fill: '#ef4444', fontSize: 11, position: 'insideTopLeft' }} 
              />

              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#0f172a', 
                  borderRadius: '12px', 
                  border: '1px solid #334155',
                  color: '#f8fafc',
                  fontSize: '12px'
                }} 
              />
              <Legend verticalAlign="top" height={36} />

              <Line 
                type="monotone" 
                dataKey="gasLevel" 
                name="Gas Concentration (ppm)"
                stroke={status === 'DANGER' ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : '#10b981'} 
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 6, fill: '#10b981' }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Legend / Safety Boundaries Note */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Safe Zone (0–300 ppm)</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>Warning Zone (300–600 ppm)</span>
            </span>
            <span className="flex items-center space-x-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>Danger Zone (600+ ppm)</span>
            </span>
          </div>
          <span className="font-mono text-[11px]">Sampling: Every {telemetry?.simulation.intervalMs || 1500}ms</span>
        </div>
      </div>

      {/* Recent Sensor Readings Table (Requirement 10) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Recent Telemetry Readings Stream</h3>
          </div>
          <button 
            onClick={() => fetchHistoricalData(timeRange)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
            title="Refresh stream"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3 font-bold">Timestamp</th>
                <th className="pb-3 font-bold">Gas Level (PPM)</th>
                <th className="pb-3 font-bold">Risk Level</th>
                <th className="pb-3 font-bold">Status</th>
                <th className="pb-3 font-bold">Zone Sensor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
              {chartData.slice(-10).reverse().map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">{item.time}</td>
                  <td className="py-2.5 font-bold text-slate-900 dark:text-white">
                    {item.gasLevel} ppm
                  </td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      item.risk === 'CRITICAL' || item.risk === 'HIGH' 
                        ? 'bg-rose-500/20 text-rose-400' 
                        : item.risk === 'MEDIUM' 
                          ? 'bg-amber-500/20 text-amber-400' 
                          : 'bg-emerald-500/20 text-emerald-400'
                    }`}>
                      {item.risk}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span className={`font-bold ${
                      item.status === 'DANGER' ? 'text-rose-500' : item.status === 'WARNING' ? 'text-amber-500' : 'text-emerald-500'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-2.5 text-slate-500 text-[11px] font-sans">
                    Virtual MQ-2 Node 01
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
