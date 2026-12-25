import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { EmergencyBanner } from './components/EmergencyBanner';
import { ExtremeGasModal } from './components/ExtremeGasModal';
import { LpgRefillModal } from './components/LpgRefillModal';
import { LpgBookingModal } from './components/LpgBookingModal';
import { SafetyDisclaimer } from './components/SafetyDisclaimer';
import { Dashboard } from './pages/Dashboard';
import { ElectricalSafety } from './pages/ElectricalSafety';
import { FireSafety } from './pages/FireSafety';
import { LpgManagement } from './pages/LpgManagement';
import { SmartBooking } from './pages/SmartBooking';
import { ConsumptionAnalytics } from './pages/ConsumptionAnalytics';
import { EmergencyHistory } from './pages/EmergencyHistory';
import { LiveMonitoring } from './pages/LiveMonitoring';
import { SimulationCenter } from './pages/SimulationCenter';
import { AlertHistory } from './pages/AlertHistory';
import { Analytics } from './pages/Analytics';
import { AIAnalysis } from './pages/AIAnalysis';
import { Settings } from './pages/Settings';

export const App: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-emerald-400 font-mono text-sm">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
          <span>INITIALIZING SMARTGAS AI TELEMETRY...</span>
        </div>
      </div>
    );
  }

  // If not logged in, display modern Login page
  if (!isAuthenticated) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 flex transition-colors duration-300">
      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        isOpen={isSidebarOpen} 
        setIsOpen={setIsSidebarOpen} 
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <Navbar onMenuClick={() => setIsSidebarOpen(true)} />

        {/* Dynamic Page Views */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {currentTab === 'dashboard' && <Dashboard onNavigate={setCurrentTab} />}
          {currentTab === 'electrical-safety' && <ElectricalSafety />}
          {currentTab === 'fire-safety' && <FireSafety />}
          {currentTab === 'lpg-management' && <LpgManagement onNavigate={setCurrentTab} />}
          {currentTab === 'smart-booking' && <SmartBooking />}
          {currentTab === 'consumption-analytics' && <ConsumptionAnalytics onNavigate={setCurrentTab} />}
          {currentTab === 'emergency-history' && <EmergencyHistory />}
          {currentTab === 'live-monitoring' && <LiveMonitoring />}
          {currentTab === 'simulation-center' && <SimulationCenter />}
          {currentTab === 'alerts' && <AlertHistory />}
          {currentTab === 'analytics' && <Analytics />}
          {currentTab === 'ai-analysis' && <AIAnalysis />}
          {currentTab === 'settings' && <Settings />}

          {/* Mandatory Safety Disclaimer */}
          <SafetyDisclaimer />
        </main>
      </div>

      {/* Standard Emergency Alert Banner Modal */}
      <EmergencyBanner />

      {/* Module 1: Extreme Gas Leakage (900+ PPM) Modal with 15s Countdown */}
      <ExtremeGasModal />

      {/* Module 4: LPG Refill Advisory Modal (<=25% & <=10%) */}
      <LpgRefillModal />

      {/* Module 5: Smart LPG Booking Popup Modal */}
      <LpgBookingModal />
    </div>
  );
};