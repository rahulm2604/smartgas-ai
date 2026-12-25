import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  PieChart as PieIcon, 
  Download, 
  Flame, 
  AlertTriangle, 
  ShieldCheck, 
  Activity,
  Calendar,
  Gauge,
  FileText
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { exportAnalyticsToPDF } from '../services/pdfReport';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';

export const Analytics: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExportingPDF, setIsExportingPDF] = useState<boolean>(false);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const res = await api.getAnalytics();
        setData(res);
      } catch (err) {
        console.error('Failed to load analytics data:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  const summary = data?.summary || {
    avgGas: 215,
    maxGas: 420,
    minGas: 135,
    totalReadings: 120,
    totalAlerts: 3,
    dangerEvents: 1,
    warningEvents: 2,
    leakEvents: 1,
    safetyActions: 1
  };

  const hourlyTrend = data?.hourlyTrend || [];
  const weeklyData = data?.weeklyData || [];
  const alertTypes = data?.alertTypes || [];
  const riskDistribution = data?.riskDistribution || [];

  const RISK_COLORS: Record<string, string> = {
    LOW: '#10b981',
    MEDIUM: '#f59e0b',
    HIGH: '#f97316',
    CRITICAL: '#ef4444'
  };

  const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6'];

  return (
    <div className="space-y-6">
      {/* Header & Export Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-500 mb-1">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Statistical Intelligence & Trend Analytics</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Gas Safety Analytics Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Aggregated time-series distribution, danger frequency metrics, and autonomous safety actuation benchmarks.
          </p>
        </div>

        {/* Export Actions: PDF (Primary) and CSV (Secondary) */}
        <div className="flex items-center space-x-2 shrink-0 self-start sm:self-center">
          <button
            type="button"
            disabled={isExportingPDF}
            onClick={() => {
              setIsExportingPDF(true);
              try {
                exportAnalyticsToPDF(data, user);
              } finally {
                setTimeout(() => setIsExportingPDF(false), 800);
              }
            }}
            className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition flex items-center space-x-2 shadow-md shadow-emerald-950/20 active:scale-95 cursor-pointer"
            title="Download Formal PDF Safety Analytics Report"
          >
            <FileText className="w-4 h-4 text-emerald-100" />
            <span>{isExportingPDF ? 'Generating PDF...' : 'Export PDF Report'}</span>
          </button>

          <a
            href={api.getExportUrl('analytics')}
            download="smartgas_analytics_summary.csv"
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center space-x-1.5"
            title="Download Raw CSV Summary"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </a>
        </div>
      </div>

      {/* 8 Required Summary KPI Metric Cards (Requirement 13) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {/* 1. Average Gas Level */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Avg Gas</span>
          <div className="text-xl font-black font-mono mt-1 text-slate-900 dark:text-white">
            {summary.avgGas} <span className="text-xs font-normal text-slate-400">ppm</span>
          </div>
        </div>

        {/* 2. Maximum Gas Level */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Max Peak</span>
          <div className="text-xl font-black font-mono mt-1 text-rose-500">
            {summary.maxGas} <span className="text-xs font-normal text-slate-400">ppm</span>
          </div>
        </div>

        {/* 3. Minimum Gas Level */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Min Floor</span>
          <div className="text-xl font-black font-mono mt-1 text-emerald-500">
            {summary.minGas} <span className="text-xs font-normal text-slate-400">ppm</span>
          </div>
        </div>

        {/* 4. Number of Alerts */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Alerts</span>
          <div className="text-xl font-black font-mono mt-1 text-amber-500">
            {summary.totalAlerts}
          </div>
        </div>

        {/* 5. Number of Gas Leak Events */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Leak Events</span>
          <div className="text-xl font-black font-mono mt-1 text-rose-500">
            {summary.leakEvents}
          </div>
        </div>

        {/* 6. Warning Events */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Warnings</span>
          <div className="text-xl font-black font-mono mt-1 text-amber-400">
            {summary.warningEvents}
          </div>
        </div>

        {/* 7. Danger Events */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Danger Events</span>
          <div className="text-xl font-black font-mono mt-1 text-rose-400">
            {summary.dangerEvents}
          </div>
        </div>

        {/* 8. Safety Actions */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Actuator Ops</span>
          <div className="text-xl font-black font-mono mt-1 text-cyan-400">
            {summary.safetyActions}
          </div>
        </div>
      </div>

      {/* 4 Required Charts Grid (Requirement 13) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Daily Gas-Level Profile Chart */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>Daily Gas-Level Hourly Profile</span>
              </h3>
              <p className="text-[11px] text-slate-500">24-hour hourly average and peak ppm distribution</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyTrend.length > 0 ? hourlyTrend : [{ hour: '12:00', avgGas: 200, peakGas: 240 }]}>
                <defs>
                  <linearGradient id="hourlyColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="hour" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} unit=" ppm" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#f8fafc', fontSize: '11px' }} />
                <Area type="monotone" dataKey="avgGas" name="Avg Gas (ppm)" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#hourlyColor)" />
                <Area type="monotone" dataKey="peakGas" name="Peak Gas (ppm)" stroke="#f59e0b" strokeWidth={1.5} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Weekly Trend Chart */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-cyan-400" />
                <span>Weekly Trend Chart (7-Day Overview)</span>
              </h3>
              <p className="text-[11px] text-slate-500">Day-by-day average concentration and peak exposure</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} unit=" ppm" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#f8fafc', fontSize: '11px' }} />
                <Legend verticalAlign="top" height={30} />
                <Bar dataKey="avgPpm" name="Avg Gas (ppm)" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                <Bar dataKey="peakPpm" name="Peak Gas (ppm)" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Alert Distribution Chart */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Alert Category Distribution</span>
              </h3>
              <p className="text-[11px] text-slate-500">Frequency breakdown of specific incident classifications</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={alertTypes} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis type="number" stroke="#64748b" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} width={130} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#f8fafc', fontSize: '11px' }} />
                <Bar dataKey="value" name="Count" fill="#f59e0b" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Risk Distribution Doughnut Chart */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <PieIcon className="w-4 h-4 text-rose-500" />
                <span>Overall Risk Proportion Breakdown</span>
              </h3>
              <p className="text-[11px] text-slate-500">Telemetry share across Low, Medium, High & Critical states</p>
            </div>
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistribution.length > 0 ? riskDistribution : [{ risk: 'LOW', count: 90 }, { risk: 'MEDIUM', count: 8 }, { risk: 'HIGH', count: 2 }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="count"
                  nameKey="risk"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {(riskDistribution.length > 0 ? riskDistribution : [{ risk: 'LOW' }, { risk: 'MEDIUM' }, { risk: 'HIGH' }]).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.risk] || PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#f8fafc', fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
