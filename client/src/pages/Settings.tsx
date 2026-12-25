import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Save, 
  RotateCcw, 
  Sun, 
  Moon, 
  Volume2, 
  VolumeX, 
  Bell, 
  Sliders, 
  ShieldCheck, 
  CheckCircle2,
  Gauge
} from 'lucide-react';
import { api } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useSound } from '../context/SoundContext';
import { SystemSettings } from '../types';

export const Settings: React.FC = () => {
  const { isDark, setTheme } = useTheme();
  const { soundEnabled, setSoundEnabled } = useSound();

  const [settings, setSettings] = useState<SystemSettings>({
    warningThreshold: 300,
    dangerThreshold: 600,
    simulationSpeed: 'normal',
    autoSafetyResponse: true,
    soundEnabled: true,
    notificationsEnabled: true,
    darkMode: true
  });

  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.getSettings();
        if (data) {
          setSettings(prev => ({ ...prev, ...data }));
        }
      } catch (e) {
        console.error('Failed to load settings:', e);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateSettings(settings);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.error('Failed to save settings:', e);
    }
  };

  const handleReset = async () => {
    const defaults: SystemSettings = {
      warningThreshold: 300,
      dangerThreshold: 600,
      simulationSpeed: 'normal',
      autoSafetyResponse: true,
      soundEnabled: true,
      notificationsEnabled: true,
      darkMode: true
    };
    setSettings(defaults);
    setTheme(true);
    setSoundEnabled(true);
    try {
      await api.updateSettings(defaults);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.error('Failed to reset settings:', e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-500 mb-1">
          <SettingsIcon className="w-3.5 h-3.5" />
          <span>System Parameters & Threshold Calibration</span>
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          System Configuration & Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Configure sensor trigger thresholds, simulation timing, autonomous actuators, and sensory feedback.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {savedSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center space-x-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4" />
            <span>Settings saved successfully to SQLite database!</span>
          </div>
        )}

        {/* Section 1: Gas Safety Thresholds */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
            <Gauge className="w-4 h-4 text-emerald-500" />
            <span>Gas Concentration Trigger Thresholds (PPM)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Warning Threshold (PPM)
              </label>
              <input
                type="number"
                min={150}
                max={500}
                value={settings.warningThreshold}
                onChange={(e) => setSettings({ ...settings, warningThreshold: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Standard baseline default: 300 ppm
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Danger Threshold (PPM)
              </label>
              <input
                type="number"
                min={400}
                max={1200}
                value={settings.dangerThreshold}
                onChange={(e) => setSettings({ ...settings, dangerThreshold: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/50"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Triggers forced ventilation and valve closure: 600 ppm
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Automation & Actuators */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <span>Autonomous Safety & Simulation Automation</span>
          </h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Automatic Safety Response (Fan & Gas Valve Lock)
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Automatically turns on exhaust fan and locks simulated gas valve when DANGER is reached
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoSafetyResponse}
                onChange={(e) => setSettings({ ...settings, autoSafetyResponse: e.target.checked })}
                className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Simulation Clock Speed Preset
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Interval between software gas telemetry ticks
                </p>
              </div>
              <select
                value={settings.simulationSpeed}
                onChange={(e) => setSettings({ ...settings, simulationSpeed: e.target.value as any })}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="slow">Slow (3.0s)</option>
                <option value="normal">Normal (1.5s)</option>
                <option value="fast">Fast (0.6s)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Visual & Audio Sensory Feedback */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
            <Volume2 className="w-4 h-4 text-amber-500" />
            <span>Theme & Sensory Feedback</span>
          </h3>

          <div className="space-y-4">
            {/* Theme selector */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">Theme Mode</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Switch between sleek industrial dark mode or crisp light theme</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setTheme(true);
                    setSettings({ ...settings, darkMode: true });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition ${
                    isDark ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTheme(false);
                    setSettings({ ...settings, darkMode: false });
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition ${
                    !isDark ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light Mode</span>
                </button>
              </div>
            </div>

            {/* Sound alert toggle */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">Acoustic Buzzer Alarm (Web Audio API)</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Play synthesized emergency dual-tone alarm buzzer on critical gas danger</p>
              </div>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => {
                  setSoundEnabled(e.target.checked);
                  setSettings({ ...settings, soundEnabled: e.target.checked });
                }}
                className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </div>

            {/* In-app notification toasts */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">In-App Notification Alerts</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Show notifications when state transitions or AI detects abnormal patterns</p>
              </div>
              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(e) => setSettings({ ...settings, notificationsEnabled: e.target.checked })}
                className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            className="py-3 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs tracking-wider uppercase shadow-lg shadow-emerald-950/20 flex items-center space-x-2 transition"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings to SQLite</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="py-3 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs flex items-center space-x-2 transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Settings to Defaults</span>
          </button>
        </div>
      </form>
    </div>
  );
};
