import React from 'react';
import { Fuel, AlertTriangle, Calendar, ShoppingCart, X } from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';

export const LpgRefillModal: React.FC = () => {
  const { isRefillModalOpen, setIsRefillModalOpen, telemetry, openBookingModal } = useSimulation();

  if (!isRefillModalOpen || !telemetry?.lpg) return null;

  const lpg = telemetry.lpg;
  const isCritical = lpg.currentPercentage <= 10;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className={`relative w-full max-w-lg rounded-3xl bg-[#111827] border-2 shadow-2xl p-6 sm:p-8 text-white overflow-hidden ${
        isCritical ? 'border-rose-500 glow-rose' : 'border-amber-500'
      }`}>
        <button
          onClick={() => setIsRefillModalOpen(false)}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-4 mb-5">
          <div className={`p-4 rounded-2xl ${
            isCritical ? 'bg-rose-500/20 text-rose-500 ring-2 ring-rose-500 animate-bounce' : 'bg-amber-500/20 text-amber-500 ring-2 ring-amber-500'
          }`}>
            <Fuel className="w-8 h-8" />
          </div>
          <div>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider ${
              isCritical ? 'bg-rose-500 text-white' : 'bg-amber-500 text-black'
            }`}>
              {isCritical ? 'CRITICAL LEVEL (<=10%)' : 'REFILL ADVISORY (<=25%)'}
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-1">
              {isCritical ? 'CRITICAL LPG LEVEL!' : 'LOW LPG LEVEL DETECTED!'}
            </h2>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 mb-6 space-y-3 text-sm">
          <div className="flex justify-between items-center text-slate-300">
            <span>Remaining Gas Level:</span>
            <span className="font-mono font-bold text-lg text-white">
              {lpg.currentPercentage}% ({lpg.remainingKg} kg)
            </span>
          </div>

          <div className="flex justify-between items-center text-slate-300">
            <span>Estimated Remaining Days:</span>
            <span className="font-mono font-bold text-amber-400 flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span>{lpg.estimatedRemainingDays} Days</span>
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800 text-xs text-slate-400 leading-relaxed">
            {isCritical
              ? 'Please arrange a refill immediately to avoid interruption to domestic fuel supply.'
              : 'Your cylinder has reached 25% reserve threshold. Recommended Action: Book your LPG refill now to avoid delivery lead-time delays.'}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => openBookingModal()}
            className="w-full sm:flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm tracking-wide shadow-lg shadow-emerald-950/50 flex items-center justify-center space-x-2 transition active:scale-95"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>BOOK LPG REFILL NOW</span>
          </button>

          <button
            onClick={() => setIsRefillModalOpen(false)}
            className="w-full sm:w-auto py-3.5 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition"
          >
            Remind Later
          </button>
        </div>
      </div>
    </div>
  );
};