import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Flame, 
  ZapOff, 
  Droplets, 
  Search, 
  RotateCcw, 
  Download, 
  Clock, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';
import { api } from '../services/api';

export const EmergencyHistory: React.FC = () => {
  const [emergencyEvents, setEmergencyEvents] = useState<any[]>([]);
  const [roomFireEvents, setRoomFireEvents] = useState<any[]>([]);
  const [electricalEvents, setElectricalEvents] = useState<any[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const loadData = async () => {
    try {
      const [emerg, fire, elec] = await Promise.all([
        api.getEmergencyHistory(),
        api.getRoomFireEvents(),
        api.getElectricalSafetyEvents()
      ]);
      setEmergencyEvents(emerg);
      setRoomFireEvents(fire);
      setElectricalEvents(elec);
    } catch (e) {}
  };

  useEffect(() => {
    loadData();
  }, []);

  // Merge into a unified chronological log
  const unifiedLogs: any[] = [
    ...emergencyEvents.map(e => ({
      id: `EMERG-${e.id}`,
      type: e.category,
      severity: e.severity,
      title: e.details,
      room: e.affectedRoom || 'Facility-wide',
      timestamp: e.timestamp,
      icon: e.category === 'FIRE_EMERGENCY' ? Flame : ShieldAlert,
      badgeColor: 'bg-rose-500/20 text-rose-400 border-rose-500/30'
    })),
    ...roomFireEvents.map(f => ({
      id: `FIRE-${f.eventId}`,
      type: 'ROOM_FIRE',
      severity: 'CRITICAL',
      title: `Fire outbreak detected at ${f.temperature?.toFixed(1)}°C (Sprinkler: ON)`,
      room: f.roomName,
      timestamp: f.detectionTime,
      icon: Droplets,
      badgeColor: 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    })),
    ...electricalEvents.map(el => ({
      id: `ELEC-${el.id}`,
      type: 'ELECTRICAL_CUTOFF',
      severity: el.powerStatus === 'OFF' ? 'HIGH' : 'NORMAL',
      title: `${el.triggerReason} (Power: ${el.powerStatus})`,
      room: el.roomName || 'Main Breaker',
      timestamp: el.timestamp,
      icon: ZapOff,
      badgeColor: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    }))
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const filteredLogs = unifiedLogs.filter(log => {
    const matchesFilter = selectedFilter === 'all' 
      ? true 
      : selectedFilter === 'gas' ? log.type.includes('GAS') 
      : selectedFilter === 'fire' ? log.type.includes('FIRE') 
      : log.type.includes('ELECTRICAL');

    const matchesSearch = log.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.room?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.id?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-[#111827] to-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-white">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-rose-400 mb-1">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Master Audit Registry • Module 7 & 8</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Comprehensive Emergency Event History
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl">
            Unified chronological audit trail of extreme gas leaks (900+ PPM), room fire outbreaks, and automated electrical disconnects.
          </p>
        </div>

        <button
          onClick={loadData}
          className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition active:scale-95 flex items-center space-x-1.5 self-start lg:self-center"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="text-xs font-bold">Refresh</span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="p-4 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center space-x-1 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All Incidents' },
            { id: 'gas', label: 'Extreme Gas' },
            { id: 'fire', label: 'Room Fires' },
            { id: 'elec', label: 'Electrical Cutoffs' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                selectedFilter === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search audit trail..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Events Timeline / Table */}
      <div className="rounded-3xl p-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                <th className="pb-3 px-3">Event Ref</th>
                <th className="pb-3 px-3">Timestamp</th>
                <th className="pb-3 px-3">Classification</th>
                <th className="pb-3 px-3">Zone / Room</th>
                <th className="pb-3 px-3">Incident Description & Autonomous Action</th>
                <th className="pb-3 px-3">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-[11px]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 font-sans">
                    No emergency records matching the current filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => {
                  const Icon = log.icon;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                      <td className="py-3 px-3 font-bold text-slate-900 dark:text-white font-mono">
                        {log.id}
                      </td>
                      <td className="py-3 px-3 text-slate-400">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${log.badgeColor}`}>
                          {log.type}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-sans font-semibold text-slate-300">
                        {log.room}
                      </td>
                      <td className="py-3 px-3 font-sans text-slate-200">
                        <div className="flex items-center space-x-1.5">
                          <Icon className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>{log.title}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.severity === 'CRITICAL' ? 'bg-rose-500 text-white' : 'bg-amber-500/20 text-amber-400'
                        }`}>
                          {log.severity}
                        </span>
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
