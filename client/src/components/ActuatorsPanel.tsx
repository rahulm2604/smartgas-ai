import React from 'react';
import { 
  Fan, 
  Lock, 
  Unlock, 
  Volume2, 
  VolumeX, 
  ShieldAlert, 
  ShieldCheck, 
  Siren, 
  Zap, 
  ZapOff, 
  Droplets 
} from 'lucide-react';
import { ActuatorState } from '../types';

interface ActuatorsPanelProps {
  actuators: ActuatorState;
}

export const ActuatorsPanel: React.FC<ActuatorsPanelProps> = ({ actuators }) => {
  const isFanOn = actuators.exhaustFan === 'ON';
  const isValveClosed = actuators.gasShutOff === 'CLOSED';
  const isBuzzerOn = actuators.buzzer === 'ON';
  const isEmergencyActive = actuators.emergencyAlert === 'ACTIVE';
  const isSafetyModeActive = actuators.safetyMode === 'ACTIVE';
  const isPowerOn = (actuators.mainPower || 'ON') === 'ON';
  const isSprinklerActive = actuators.waterSprinklers === 'ON';

  return (
    <div className="rounded-3xl p-5 sm:p-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800 gap-2">
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <span>Simulated Safety Actuators & Systems</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time software simulation of automated facility countermeasures & isolations
          </p>
        </div>
        <div className="flex items-center space-x-2 self-start sm:self-center">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Safety Protocol:</span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
            isSafetyModeActive 
              ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30 animate-pulse' 
              : 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
          }`}>
            {isSafetyModeActive ? 'EMERGENCY ACTIVE' : 'NORMAL STANDBY'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {/* 1. Exhaust Fan Card */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 ${
          isFanOn 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-slate-900 dark:text-white' 
            : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`p-2 rounded-xl ${
              isFanOn ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
            }`}>
              <Fan className={`w-4 h-4 ${isFanOn ? 'animate-spin' : ''}`} />
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
              isFanOn ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}>
              {actuators.exhaustFan}
            </span>
          </div>
          <div className="font-bold text-xs">Exhaust Fan</div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isFanOn ? 'Active forced air' : 'Standby idle'}
          </p>
        </div>

        {/* 2. Gas Shut-Off Valve Card */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 ${
          isValveClosed 
            ? 'bg-rose-500/10 border-rose-500/30 text-slate-900 dark:text-white' 
            : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`p-2 rounded-xl ${
              isValveClosed ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
            }`}>
              {isValveClosed ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
              isValveClosed ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}>
              {actuators.gasShutOff}
            </span>
          </div>
          <div className="font-bold text-xs">Gas Valve</div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isValveClosed ? 'Solenoid isolated' : 'Normal supply'}
          </p>
        </div>

        {/* 3. Audio Buzzer Card */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 ${
          isBuzzerOn 
            ? 'bg-amber-500/10 border-amber-500/30 text-slate-900 dark:text-white' 
            : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`p-2 rounded-xl ${
              isBuzzerOn ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
            }`}>
              {isBuzzerOn ? <Volume2 className="w-4 h-4 animate-pulse" /> : <VolumeX className="w-4 h-4" />}
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
              isBuzzerOn ? 'bg-amber-500 text-black font-extrabold animate-pulse' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}>
              {actuators.buzzer}
            </span>
          </div>
          <div className="font-bold text-xs">Buzzer Horn</div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isBuzzerOn ? 'Pulsing dual-tone' : 'Muted standby'}
          </p>
        </div>

        {/* 4. Emergency Alert Mode Card */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 ${
          isEmergencyActive 
            ? 'bg-rose-500/10 border-rose-500/30 text-slate-900 dark:text-white' 
            : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`p-2 rounded-xl ${
              isEmergencyActive ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
            }`}>
              <Siren className={`w-4 h-4 ${isEmergencyActive ? 'animate-bounce' : ''}`} />
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
              isEmergencyActive ? 'bg-rose-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}>
              {actuators.emergencyAlert}
            </span>
          </div>
          <div className="font-bold text-xs">Emergency Alert</div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isEmergencyActive ? 'Dispatch broadcast' : 'Routine monitoring'}
          </p>
        </div>

        {/* 5. Main Electrical Power (Module 1) */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 ${
          !isPowerOn 
            ? 'bg-rose-500/15 border-rose-500/40 text-rose-300' 
            : 'bg-emerald-500/10 border-emerald-500/30 text-slate-900 dark:text-white'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`p-2 rounded-xl ${
              !isPowerOn ? 'bg-rose-500/20 text-rose-400 animate-pulse' : 'bg-emerald-500/20 text-emerald-400'
            }`}>
              {!isPowerOn ? <ZapOff className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
              !isPowerOn ? 'bg-rose-600 text-white animate-pulse' : 'bg-emerald-600 text-white'
            }`}>
              {actuators.mainPower || 'ON'}
            </span>
          </div>
          <div className="font-bold text-xs">Electrical Power</div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            {!isPowerOn ? 'Power safely isolated' : 'Energized 230V line'}
          </p>
        </div>

        {/* 6. Fire Sprinklers System (Module 2) */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 ${
          isSprinklerActive 
            ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 animate-pulse' 
            : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className={`p-2 rounded-xl ${
              isSprinklerActive ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
            }`}>
              <Droplets className={`w-4 h-4 ${isSprinklerActive ? 'animate-bounce' : ''}`} />
            </div>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
              isSprinklerActive ? 'bg-cyan-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}>
              {isSprinklerActive ? 'ON' : 'OFF'}
            </span>
          </div>
          <div className="font-bold text-xs">Room Sprinklers</div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
            {isSprinklerActive ? 'Active in target room' : 'Armed standby'}
          </p>
        </div>
      </div>
    </div>
  );
};