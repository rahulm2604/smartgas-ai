import React from 'react';
import { 
  LayoutDashboard, 
  Activity, 
  Cpu, 
  BellRing, 
  BarChart3, 
  Sparkles, 
  Settings, 
  ShieldAlert,
  Flame, 
  CheckCircle2, 
  AlertTriangle,
  X,
  Zap,
  Fuel,
  ShoppingCart,
  Clock
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab, isOpen, setIsOpen }) => {
  const { telemetry, simulateLeak } = useSimulation();

  const status = telemetry?.status || 'SAFE';
  const isDanger = status === 'DANGER';
  const isFireEmergency = !!telemetry?.fireEmergency?.isEmergency;
  const isExtremeGas = (telemetry?.gasLevel || 0) >= 900;

  const navItems = [
    { id: 'dashboard', label: 'Gas Monitoring', icon: LayoutDashboard },
    { id: 'electrical-safety', label: 'Electrical Safety', icon: Zap, badge: telemetry?.actuators?.mainPower === 'OFF' ? 'OFF' : undefined },
    { id: 'fire-safety', label: 'Fire Safety', icon: Flame, badge: isFireEmergency ? 'FIRE' : undefined },
    { id: 'lpg-management', label: 'LPG Fuel Management', icon: Fuel, badge: (telemetry?.lpg?.currentPercentage || 100) <= 25 ? 'LOW' : undefined },
    { id: 'smart-booking', label: 'Smart LPG Booking', icon: ShoppingCart },
    { id: 'consumption-analytics', label: 'Consumption Analytics', icon: BarChart3 },
    { id: 'emergency-history', label: 'Emergency History', icon: ShieldAlert, badge: isExtremeGas || isFireEmergency ? '!' : undefined },
    { id: 'live-monitoring', label: 'Live Waveforms', icon: Activity },
    { id: 'ai-analysis', label: 'AI Gas Safety', icon: Sparkles, highlight: true },
    { id: 'simulation-center', label: 'Simulation Center', icon: Cpu },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside className={`
        fixed top-0 bottom-0 left-0 z-50 w-72 flex flex-col
        bg-white dark:bg-[#0f172a] border-r border-slate-200 dark:border-slate-800/80
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`p-2.5 rounded-xl transition-all duration-300 ${
              isDanger 
                ? 'bg-rose-500/20 text-rose-500 ring-2 ring-rose-500 animate-pulse' 
                : 'bg-emerald-500/15 text-emerald-500 dark:bg-emerald-500/20 ring-1 ring-emerald-500/30'
            }`}>
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-emerald-500 to-cyan-500 bg-clip-text text-transparent">
                  SmartGas AI
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-tight">
                Intelligent Gas Leakage & Alert
              </p>
            </div>
          </div>

          <button 
            onClick={() => setIsOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentTab(item.id);
                  setIsOpen(false);
                }}
                className={`
                  w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                  ${isActive 
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/30 shadow-sm' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }
                  ${item.highlight && !isActive ? 'hover:text-cyan-400' : ''}
                `}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-500' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-500 text-white animate-pulse">
                    {item.badge}
                  </span>
                )}
                {item.highlight && !isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Simulated Leak Action Button */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80">
          <button
            onClick={() => simulateLeak()}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white text-xs font-bold tracking-wider uppercase shadow-lg shadow-rose-900/30 hover:shadow-rose-900/50 flex items-center justify-center space-x-2 transition-all active:scale-95"
          >
            <Flame className="w-4 h-4 animate-bounce" />
            <span>🚨 Simulate Gas Leak</span>
          </button>
        </div>

        {/* System Status Telemetry Widget (Requirement 19) */}
        <div className="p-4 mx-3 mb-4 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="font-semibold uppercase tracking-wider text-[10px] text-slate-500 dark:text-slate-400">
              System Status
            </span>
            <span className="flex items-center space-x-1 text-[10px] text-emerald-500 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>SIM ONLINE</span>
            </span>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">Gas Monitoring:</span>
              <span className="font-semibold text-emerald-500">ACTIVE</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Leak Detection:</span>
              <span className="font-semibold text-emerald-500">ACTIVE</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">AI Analysis:</span>
              <span className="font-semibold text-cyan-400">ACTIVE</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Alert System:</span>
              <span className="font-semibold text-emerald-500">ACTIVE</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800 font-bold">
              <span className="text-slate-500">Overall Safety:</span>
              <span className={
                isDanger 
                  ? 'text-rose-500 flex items-center space-x-1 font-bold animate-pulse' 
                  : status === 'WARNING' 
                    ? 'text-amber-500 flex items-center space-x-1 font-bold' 
                    : 'text-emerald-500 flex items-center space-x-1 font-bold'
              }>
                {isDanger ? (
                  <>
                    <AlertTriangle className="w-3 h-3" />
                    <span>DANGER</span>
                  </>
                ) : status === 'WARNING' ? (
                  <>
                    <AlertTriangle className="w-3 h-3" />
                    <span>WARNING</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    <span>SAFE</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
