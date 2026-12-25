import React, { useState, useEffect } from 'react';
import { 
  BellRing, 
  Search, 
  Filter, 
  Download, 
  Trash2, 
  CheckCircle, 
  AlertTriangle, 
  AlertCircle,
  RefreshCw,
  ArrowUpDown,
  FileText
} from 'lucide-react';
import { api } from '../services/api';
import { AlertItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { exportAlertsToPDF } from '../services/pdfReport';

export const AlertHistory: React.FC = () => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [isExportingPDF, setIsExportingPDF] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const fetchAlerts = async () => {
    setIsLoading(true);
    try {
      const data = await api.getAlerts({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        risk: riskFilter !== 'all' ? riskFilter : undefined,
        search: search ? search : undefined
      });
      setAlerts(data);
    } catch (e) {
      console.error('Failed to load alerts:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [statusFilter, riskFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAlerts();
  };

  const handleAcknowledge = async (id: number) => {
    try {
      await api.acknowledgeAlert(id);
      fetchAlerts();
    } catch (e) {
      console.error('Failed to ack alert:', e);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(`Delete alert record #${id}?`)) return;
    try {
      await api.deleteAlert(id);
      setAlerts(prev => prev.filter(a => a.id !== id));
    } catch (e) {
      console.error('Failed to delete alert:', e);
    }
  };

  const sortedAlerts = [...alerts].sort((a, b) => {
    const timeA = new Date(a.timestamp).getTime();
    const timeB = new Date(b.timestamp).getTime();
    return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
  });

  return (
    <div className="space-y-6">
      {/* Header and Export Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-500 mb-1">
            <BellRing className="w-3.5 h-3.5" />
            <span>Audit & Incident Logs</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Safety Alert & Incident History
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Complete historical audit trail of detected threshold breaches, autonomous actuator engagements, and operator acknowledgments.
          </p>
        </div>

        {/* Export Actions: PDF (Primary) and CSV (Secondary) */}
        <div className="flex items-center space-x-2 shrink-0 self-start sm:self-center">
          <button
            type="button"
            disabled={isExportingPDF || alerts.length === 0}
            onClick={() => {
              setIsExportingPDF(true);
              try {
                exportAlertsToPDF(alerts, user);
              } finally {
                setTimeout(() => setIsExportingPDF(false), 800);
              }
            }}
            className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition flex items-center space-x-2 shadow-md shadow-emerald-950/20 active:scale-95 cursor-pointer"
            title="Download Formal PDF Incident Audit Trail"
          >
            <FileText className="w-4 h-4 text-emerald-100" />
            <span>{isExportingPDF ? 'Generating PDF...' : 'Export PDF Report'}</span>
          </button>

          <a
            href={api.getExportUrl('alerts')}
            download="smartgas_alerts.csv"
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center space-x-1.5"
            title="Download Raw CSV Data"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </a>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by alert type or action..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </form>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Resolved">Resolved</option>
          </select>

          {/* Risk Filter */}
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
          >
            <option value="all">All Risks</option>
            <option value="HIGH">High / Critical</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {/* Sort order toggle */}
          <button
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-200 transition"
            title={`Sort ${sortOrder === 'desc' ? 'Oldest First' : 'Newest First'}`}
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>

          {/* Refresh */}
          <button
            onClick={fetchAlerts}
            className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-200 transition"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Alert History Table (Requirement 12) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider font-bold">
                <th className="pb-3.5">Time</th>
                <th className="pb-3.5">Gas Level</th>
                <th className="pb-3.5">Risk</th>
                <th className="pb-3.5">Alert</th>
                <th className="pb-3.5">Action</th>
                <th className="pb-3.5">Status</th>
                <th className="pb-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {sortedAlerts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No alert logs found matching criteria.
                  </td>
                </tr>
              ) : (
                sortedAlerts.map((alert) => {
                  const timeFormatted = new Date(alert.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                  });

                  return (
                    <tr key={alert.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition font-mono">
                      <td className="py-3 text-slate-600 dark:text-slate-400 font-sans">{timeFormatted}</td>
                      <td className="py-3 font-bold text-slate-900 dark:text-white">
                        {Math.round(alert.gasLevel)} ppm
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          alert.risk === 'HIGH' || alert.risk === 'CRITICAL'
                            ? 'bg-rose-500/15 text-rose-500'
                            : alert.risk === 'MEDIUM'
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-emerald-500/15 text-emerald-500'
                        }`}>
                          {alert.risk}
                        </span>
                      </td>
                      <td className="py-3 text-slate-800 dark:text-slate-200 font-sans font-medium">
                        {alert.alertType}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-400 font-sans text-[11px]">
                        {alert.actionTaken}
                      </td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          alert.status === 'Active'
                            ? 'bg-rose-500 text-white animate-pulse'
                            : alert.status === 'Acknowledged'
                              ? 'bg-amber-500 text-black'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}>
                          {alert.status}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-2 font-sans">
                        {alert.status === 'Active' && (
                          <button
                            onClick={() => handleAcknowledge(alert.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition"
                          >
                            Ack
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(alert.id)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-400 transition"
                          title="Delete record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
