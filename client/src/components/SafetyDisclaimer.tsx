import React from 'react';
import { Info } from 'lucide-react';

export const SafetyDisclaimer: React.FC = () => {
  return (
    <footer className="mt-8 mb-4 p-4 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
      <div className="flex items-start space-x-3">
        <Info className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold text-slate-700 dark:text-slate-300">Safety Disclaimer: </span>
          This application is a software simulation developed for educational and demonstration purposes. Simulated gas readings and safety actions do not represent certified gas detection equipment and must not be relied upon for real-world emergency protection.
        </div>
      </div>
    </footer>
  );
};
