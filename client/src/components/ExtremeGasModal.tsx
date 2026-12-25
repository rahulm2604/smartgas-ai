import React, { useState, useEffect } from 'react';
import { AlertOctagon, ZapOff, Zap, ShieldAlert, AlertTriangle, Clock } from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';

export const ExtremeGasModal: React.FC = () => {
  const { 
    isExtremeGasModalOpen, 
    telemetry, 
    handleTurnOffPower, 
    handleKeepPowerOn 
  } = useSimulation();

  const [countdown, setCountdown] = useState<number>(15);
  const [showWarningNotice, setShowWarningNotice] = useState<boolean>(false);

  useEffect(() => {
    let timer: any = null;
    if (isExtremeGasModalOpen) {
      setCountdown(15);
      setShowWarningNotice(false);

      timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (timer) clearInterval(timer);
            // Automatic power cutoff action after 15 seconds
            handleTurnOffPower();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isExtremeGasModalOpen]);

  if (!isExtremeGasModalOpen || !telemetry) return null;

  const gasPpm = telemetry.gasLevel;
  const progressPct = ((15 - countdown) / 15) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="relative w-full max-w-2xl rounded-3xl bg-[#0f111a] border-2 border-red-600 shadow-2xl glow-rose p-6 sm:p-8 text-white overflow-hidden">
        {/* Animated pulsating top red strip */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-600 via-amber-500 to-red-600 animate-pulse" />

        {/* Modal Header */}
        <div className="flex items-center space-x-4 mb-6">
          <div className="p-4 rounded-2xl bg-red-600/20 text-red-500 ring-2 ring-red-500 animate-bounce">
            <AlertOctagon className="w-10 h-10" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-600 text-white animate-pulse">
                LEVEL 4 CRITICAL EMERGENCY
              </span>
              <span className="text-xs font-mono text-red-400">900+ PPM PROTOCOL</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-1">
              EXTREME GAS LEAKAGE DETECTED!
            </h2>
          </div>
        </div>

        {/* PPM Meter & Alert Message */}
        <div className="p-5 rounded-2xl bg-red-950/40 border border-red-500/40 mb-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-red-400 block">
                Current Gas Concentration:
              </span>
              <div className="text-4xl font-black text-red-400 font-mono mt-1">
                {gasPpm} <span className="text-base font-normal text-slate-300">PPM</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold text-slate-400 block">Safety Category:</span>
              <span className="text-lg font-black text-red-500 uppercase tracking-wider">
                EXTREME HAZARD
              </span>
            </div>
          </div>
          <p className="text-xs text-red-200 mt-3 leading-relaxed">
            Concentration exceeds the explosive threshold. Any electrical spark from light switches, appliances, or relays can trigger catastrophic ignition.
          </p>
        </div>

        {/* The Question & 15-Second Visible Countdown */}
        <div className="mb-6 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base sm:text-lg font-extrabold text-amber-400 flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              <span>Do you want to turn OFF the main electrical power?</span>
            </h3>
            <span className="flex items-center space-x-1 font-mono text-sm font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/30">
              <Clock className="w-4 h-4 animate-spin" />
              <span>{countdown}s</span>
            </span>
          </div>

          <p className="text-xs text-slate-400 mb-3">
            Automatic safety action will isolate electrical power when the timer expires to prevent spark hazards.
          </p>

          {/* Progress bar */}
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-amber-500 to-red-600 transition-all duration-1000 ease-linear rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Strong Warning Notice (when user presses KEEP POWER ON) */}
        {showWarningNotice && (
          <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs mb-6 space-y-2 animate-in fade-in">
            <div className="font-extrabold flex items-center space-x-2 text-sm text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              <span>CRITICAL SAFETY WARNING:</span>
            </div>
            <p>
              ⚠️ <b>DO NOT OPERATE ANY ELECTRICAL SWITCHES OR UNPLUG DEVICES!</b> Static discharge or relay sparks can ignite concentrated LPG vapor.
            </p>
            <p className="font-semibold text-white">
              Evacuate all persons immediately. Leave doors/windows open if already reachable without turning on electrical switches.
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => handleTurnOffPower()}
            className="w-full sm:flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 text-white font-black text-sm tracking-wider uppercase shadow-xl shadow-red-950/60 active:scale-95 transition-all flex items-center justify-center space-x-2 animate-pulse"
          >
            <ZapOff className="w-5 h-5" />
            <span>TURN OFF NOW ({countdown}s)</span>
          </button>

          <button
            onClick={() => {
              if (!showWarningNotice) {
                setShowWarningNotice(true);
              } else {
                handleKeepPowerOn();
              }
            }}
            className="w-full sm:w-auto py-4 px-6 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold text-xs tracking-wider uppercase transition active:scale-95 flex items-center justify-center space-x-2"
          >
            <Zap className="w-4 h-4 text-amber-400" />
            <span>KEEP POWER ON</span>
          </button>
        </div>

        {/* Mandatory Simulation Disclaimer */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-slate-500 text-center">
          ⚡ <b>Software Simulation Notice:</b> This is only a simulated software action. Never connects to or controls a real electrical breaker.
        </div>
      </div>
    </div>
  );
};