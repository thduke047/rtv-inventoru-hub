/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import {
  Menu,
  Shield,
  Clock,
  Radio,
  ExternalLink,
  Github,
  Sun,
  Activity
} from 'lucide-react';

import { UserSession, InventoryItem, MovementLog, SystemSettings } from './types';
import {
  getInventory,
  saveInventory,
  getLogs,
  saveLogs,
  getSettings,
  saveSettings,
  getSession,
  saveSession,
  logAction,
  resetDatabase,
  initializeDB
} from './db';

import { ToastContainer, ToastType } from './Toast';
import { LoginPage } from './LoginPage';
import { Sidebar } from './Sidebar';
import { DashboardView } from './DashboardView';
import { InventoryView } from './InventoryView';
import { TransfersView } from './TransfersView';
import { ReportsView } from './ReportsView';
import { AuditLogsView } from './AuditLogsView';
import { SettingsView } from './SettingsView';
import { UsersView } from './UsersView';
import { GlobalSearch } from './GlobalSearch';

export default function App() {
  // Initialize Database once on startup
  useEffect(() => {
    initializeDB();
  }, []);

  // Application States
  const [session, setSession] = useState<UserSession | null>(() => getSession());
  const [inventory, setInventory] = useState<InventoryItem[]>(() => getInventory());
  const [logs, setLogs] = useState<MovementLog[]>(() => getLogs());
  const [settings, setSystemSettings] = useState<SystemSettings>(() => getSettings());
  
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [toasts, setToasts] = useState<ToastType[]>([]);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Live Activity Simulation Engine
  const [isLiveSimEnabled, setIsLiveSimEnabled] = useState(false);

  // Toast dispatch helper
  const addToast = (message: string, type: ToastType['type'] = 'success') => {
    const id = Date.now().toString() + Math.random().toString().substring(2, 6);
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Synchronize state across local actions and simulated polling
  useEffect(() => {
    const handleLocalUpdate = () => {
      setInventory(getInventory());
      setLogs(getLogs());
      setSystemSettings(getSettings());
      setSession(getSession());
    };

    window.addEventListener('rtv_db_update', handleLocalUpdate);
    return () => window.removeEventListener('rtv_db_update', handleLocalUpdate);
  }, []);

  // Periodic Polling synchronization for standard real-time state consistency (every 2.5 seconds)
  useEffect(() => {
    const pollInterval = setInterval(() => {
      // Pull latest database entries silently
      const latestInv = getInventory();
      const latestLogs = getLogs();
      const latestSettings = getSettings();
      
      // Compare lengths or check updates to trigger lightweight UI sync (perfect state refresh)
      setInventory(prev => prev.length !== latestInv.length || JSON.stringify(prev[0]) !== JSON.stringify(latestInv[0]) ? latestInv : prev);
      setLogs(prev => prev.length !== latestLogs.length ? latestLogs : prev);
      setSystemSettings(latestSettings);
    }, 2500);

    return () => clearInterval(pollInterval);
  }, []);

  // Session inactivity timeout monitor (checks relative to last activity)
  useEffect(() => {
    if (!session) return;

    const interval = setInterval(() => {
      const activeSession = getSession();
      if (!activeSession) {
        setSession(null);
        addToast('Your session has expired due to inactivity. Please log back in.', 'warning');
      }
    }, 10000); // Check expiry every 10 seconds

    return () => clearInterval(interval);
  }, [session]);

  // Simulated Live Activity Telemetry Engine implementation
  useEffect(() => {
    if (!isLiveSimEnabled) return;

    const phrases = [
      {
        prefix: 'Routine diagnostics completed on',
        action: 'update' as const,
        status: null,
      },
      {
        prefix: 'Handover assessment completed for Check stock: ',
        action: 'update' as const,
        status: null,
      },
      {
        prefix: 'Emergency IT calibration performed on ',
        action: 'update' as const,
        status: 'available' as const,
      }
    ];

    const interval = setInterval(() => {
      const activeCatalog = getInventory();
      if (activeCatalog.length === 0) return;

      // Select random item
      const randIdx = Math.floor(Math.random() * activeCatalog.length);
      const item = { ...activeCatalog[randIdx] };

      // Make a sample modification
      const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
      
      item.last_update = new Date().toISOString();
      if (randomPhrase.status) {
        item.status = randomPhrase.status;
      }

      // Commit update
      const updatedCatalog = activeCatalog.map(i => i.id === item.id ? item : i);
      saveInventory(updatedCatalog);

      // Log telemetry action
      logAction(
        item.id,
        randomPhrase.action,
        `${randomPhrase.prefix} ${item.name} (${item.id}) at ${item.district.toUpperCase()}.`,
        'Logistics Engine'
      );

      // Alert UI via toast
      addToast(`Real-time update received: ${item.id} logged event.`, 'info');

    }, 14000); // Fire dispatch simulation every 14 seconds to showcase real-time updates clean and non-disturbingly!

    return () => clearInterval(interval);
  }, [isLiveSimEnabled]);

  // Trigger login state
  const handleLoginSuccess = (newSession: UserSession) => {
    setSession(newSession);
    setActiveTab('dashboard');
  };

  // Trigger logout state
  const handleLogout = () => {
    saveSession(null);
    setSession(null);
    addToast('Admin logged out securely. Credentials cleared.', 'success');
  };

  // Inventory update state dispatcher
  const handleUpdateInventory = (newInv: InventoryItem[]) => {
    setInventory(newInv);
    saveInventory(newInv);
  };

  // Save Settings from child view
  const handleSaveSettings = (newSettings: SystemSettings) => {
    setSystemSettings(newSettings);
    saveSettings(newSettings);
  };

  // Factory Restore state dispatcher
  const handleClearDatabase = () => {
    resetDatabase();
    setInventory(getInventory());
    setLogs(getLogs());
    setActiveTab('dashboard'); // push to dashboard range
  };

  // If user is not logged in, redirect to login screen
  if (!session) {
    return (
      <div id="auth-root" className="min-h-screen bg-slate-900 font-sans">
        <LoginPage onLoginSuccess={handleLoginSuccess} addToast={addToast} />
        <ToastContainer toasts={toasts} onClose={removeToast} />
      </div>
    );
  }

  return (
    <div id="application-layout" className="min-h-screen flex bg-slate-50 font-sans text-slate-800">
      
      {/* Toast alert module */}
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* Persistent Sidebar (collapsible drawer on mobile) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        session={session}
        onLogout={handleLogout}
        isMobileOpen={isMobileSidebarOpen}
        setIsMobileOpen={setIsMobileSidebarOpen}
      />

      {/* Main Panel Content wrapper */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        
        {/* Top Header navbar bar */}
        <header id="app-top-navbar" className="h-16 bg-white border-b border-slate-100 flex items-center justify-between px-6 sticky top-0 z-30 shadow-xs">
          
          {/* Hamburger Mobile Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              id="btn-sidebar-toggle"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-slate-100 rounded-xl text-slate-500 hover:text-slate-700 transition"
              aria-label="Open sidebar"
            >
              <Menu className="w-5.5 h-6" />
            </button>
            
            {/* Context breadcrumb info with miniature logo icon */}
            <div className="flex items-center gap-2.5">
              {/* Miniature RTV Logo */}
              <div className="w-8 h-8 rounded-lg bg-[#0B3C33] flex items-center justify-center shrink-0 shadow-xs border border-emerald-950/20">
                <img src="/rtv-logo.svg" alt="RTV logo" className="w-5 h-5" />
              </div>
              <span className="text-sm font-extrabold text-slate-900 hidden sm:inline">{settings.systemName}</span>
              <span className="text-slate-300 text-xs hidden sm:inline">&bull;</span>
              <span className="text-xs text-slate-400 capitalize bg-slate-100 px-2.5 py-1 rounded-full font-bold select-none cursor-default font-sans hidden md:flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                <span>Central Headquarters Hub</span>
              </span>
            </div>
          </div>

          {/* Global Search Component */}
          <div className="flex-1 max-w-sm md:max-w-md lg:max-w-lg mx-2.5 sm:mx-6 shrink">
            <GlobalSearch
              items={inventory}
              logs={logs}
              onNavigateToTab={setActiveTab}
              addToast={addToast}
            />
          </div>

          {/* Right utility buttons: simulation toggler & audit markers */}
          <div className="flex items-center gap-4 shrink-0">
            
            {/* Real-time Simulated engine toggler */}
            <label
              id="telemetry-sim-toggle"
              className="inline-flex items-center gap-2.5 cursor-pointer bg-slate-50 border border-slate-100 hover:border-slate-200 p-1.5 px-3 rounded-xl select-none text-xs text-slate-500 transition-all font-sans"
              title="Activate background simulation of regional hardware diagnostic logs."
            >
              <input
                id="checkbox-sim-toggle"
                type="checkbox"
                checked={isLiveSimEnabled}
                onChange={(e) => {
                  setIsLiveSimEnabled(e.target.checked);
                  addToast(
                    e.target.checked
                      ? 'Telemetry Simulation engine activated. Logs will receive periodic updates.'
                      : 'Telemetry Simulation engines frozen.',
                    'info'
                  );
                }}
                className="sr-only peer"
              />
              <div className="relative w-8 h-4 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2.5px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3.5 after:transition-all peer-checked:bg-indigo-600 shrink-0" />
              <div className="flex items-center gap-1">
                <Radio className={`w-3.5 h-3.5 ${isLiveSimEnabled ? 'text-indigo-600 animate-ping' : 'text-slate-400'}`} />
                <span className="font-semibold hidden md:inline">{isLiveSimEnabled ? 'Telemetry: Live Simulating' : 'Telemetry: Idle'}</span>
                <span className="font-semibold md:hidden">{isLiveSimEnabled ? 'Sim On' : 'Sim Off'}</span>
              </div>
            </label>

          </div>
        </header>

        {/* Dynamic subview panel renderer based on active tab state */}
        <main id="app-main-panel" className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto outline-none">
          {activeTab === 'dashboard' && (
            <DashboardView
              items={inventory}
              logs={logs}
              onNavigateToTab={setActiveTab}
              session={session}
              onLogout={handleLogout}
              addToast={addToast}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              items={inventory}
              onUpdateItems={handleUpdateInventory}
              onAddLog={(item_id, action, details) => logAction(item_id, action, details, session?.username || 'System')}
              addToast={addToast}
            />
          )}

          {activeTab === 'transfers' && (
            <TransfersView
              items={inventory}
              onUpdateItems={handleUpdateInventory}
              onAddLog={(item_id, action, details) => logAction(item_id, action, details, session?.username || 'System')}
              addToast={addToast}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              items={inventory}
              logs={logs}
              addToast={addToast}
            />
          )}

          {activeTab === 'audit' && session && (
            <AuditLogsView
              session={session}
              logs={logs}
              items={inventory}
              onUpdateItems={handleUpdateInventory}
              onAddLog={(item_id, action, details) => logAction(item_id, action, details, session?.username || 'System')}
              addToast={addToast}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onClearDb={handleClearDatabase}
              addToast={addToast}
            />
          )}

          {activeTab === 'users' && (session?.role === 'Super Admin' || session?.role === 'Admin') && (
            <UsersView
              session={session}
              addToast={addToast}
            />
          )}
        </main>
      </div>
    </div>
  );
}
