/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Settings,
  Clock,
  ShieldAlert,
  Save,
  RotateCcw,
  AlertTriangle,
  Info,
  MapPin,
  Plus,
  Trash2
} from 'lucide-react';
import { SystemSettings } from './types';
import { ConfirmModal } from './ConfirmModal';
import { getDistricts, saveDistricts } from '../db';

interface SettingsViewProps {
  settings: SystemSettings;
  onSaveSettings: (settings: SystemSettings) => void;
  onClearDb: () => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onClearDb,
  addToast,
}) => {
  // Input fields
  const [systemName, setSystemName] = useState(settings.systemName);
  const [sessionTimeout, setSessionTimeout] = useState(settings.sessionTimeout);

  // Districts state
  const [districts, setDistricts] = useState<string[]>(() => getDistricts());
  const [newDistrict, setNewDistrict] = useState('');

  // Synchronize state changes
  useEffect(() => {
    const handleUpdate = () => {
      setDistricts(getDistricts());
    };
    window.addEventListener('rtv_db_update', handleUpdate);
    return () => window.removeEventListener('rtv_db_update', handleUpdate);
  }, []);

  const handleCreateDistrict = () => {
    const trimmed = newDistrict.trim();
    if (!trimmed) {
      addToast('District name cannot be empty.', 'error');
      return;
    }
    const currentList = getDistricts();
    if (currentList.some(d => d.toLowerCase() === trimmed.toLowerCase())) {
      addToast(`District "${trimmed}" already exists.`, 'warning');
      return;
    }
    const updated = [...currentList, trimmed];
    saveDistricts(updated);
    setDistricts(updated);
    setNewDistrict('');
    addToast(`District "${trimmed}" created successfully and reflected system-wide!`, 'success');
  };

  const handleDeleteDistrict = (dToRemove: string) => {
    const currentList = getDistricts();
    if (['mbarara', 'kampala', 'gulu', 'jinja'].includes(dToRemove.toLowerCase())) {
      addToast(`Cannot delete default protected district "${dToRemove}".`, 'error');
      return;
    }
    if (confirm(`Are you absolutely sure you want to delete district "${dToRemove}"?`)) {
      const updated = currentList.filter(d => d.toLowerCase() !== dToRemove.toLowerCase());
      saveDistricts(updated);
      setDistricts(updated);
      addToast(`District "${dToRemove}" deleted successfully.`, 'success');
    }
  };

  // Danger Zone states
  const [confirmInput, setConfirmInput] = useState('');
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!systemName.trim()) {
      addToast('System Name is required.', 'error');
      return;
    }
    if (sessionTimeout < 1 || sessionTimeout > 1440) {
      addToast('Timeout must be between 1 and 1440 minutes.', 'error');
      return;
    }

    onSaveSettings({
      systemName: systemName.trim(),
      sessionTimeout: Math.floor(sessionTimeout),
    });

    addToast('General configuration updated successfully (local change).', 'success');
  };

  const handleSystemRestore = () => {
    onClearDb(); // resets to starting dataset
    setConfirmInput(''); // clear field
    addToast('All inventory systems permanently restored to default catalog values.', 'success');
  };

  const isResetEnabled = confirmInput === 'RESET SYSTEM';

  return (
    <div id="settings-view" className="space-y-6 animate-fade-in">
      {/* Page description header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Configuration</h1>
        <p className="text-slate-500 text-sm mt-1">Super Administrative adjustments for parameters, sessions, and emergency sandbox tools.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: General Form */}
        <div id="settings-general-panel" className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden lg:col-span-6 p-6 space-y-6">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" />
            <span>General System Parameters</span>
          </h3>

          <form onSubmit={handleSaveGeneral} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* System Name */}
              <div>
                <label htmlFor="input-system-name" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
                  System Name Label
                </label>
                <input
                  id="input-system-name"
                  type="text"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 text-slate-700 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
                  placeholder="RTV Inventory Hub"
                  value={systemName}
                  onChange={(e) => setSystemName(e.target.value)}
                />
              </div>

              {/* Session Timeout */}
              <div>
                <label htmlFor="input-session-timeout" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span>Session Inactivity Lockout (minutes)</span>
                </label>
                <input
                  id="input-session-timeout"
                  type="number"
                  required
                  min={1}
                  max={1440}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 text-slate-700 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
                  placeholder="30"
                  value={sessionTimeout}
                  onChange={(e) => setSessionTimeout(parseInt(e.target.value) || 30)}
                />
              </div>
            </div>

            {/* Hint text */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5 text-xs text-slate-500 leading-normal">
              <Info className="w-4.5 h-4.5 text-slate-400 shrink-0" />
              <span>
                These parameters govern local active rendering. Changing timeouts affects session-state cookies and forces automatic logout under Super Admin role security once inactivity crosses limits.
              </span>
            </div>

            {/* Save trigger */}
            <div className="flex justify-end pt-2 border-t border-slate-50">
              <button
                type="submit"
                id="btn-settings-save"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-lg shadow-blue-500/10 cursor-pointer transition-all"
              >
                <Save className="w-4 h-4" />
                <span>Save General Settings</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Districts Management Panel */}
        <div id="settings-districts-panel" className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden lg:col-span-6 p-6 space-y-5">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <MapPin className="w-5 h-5 text-indigo-650" />
            <span>District Administrative Management</span>
          </h3>
          <p className="text-xs text-slate-500">
            Provision and register sub-regions or operational districts within the RTV Uganda network to reflect across all modules instantly.
          </p>

          {/* Create District Form */}
          <div className="flex gap-2">
            <input
              type="text"
              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 text-slate-705 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans font-semibold placeholder:text-slate-400"
              placeholder="e.g. Masaka"
              value={newDistrict}
              onChange={(e) => setNewDistrict(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateDistrict();
                }
              }}
            />
            <button
              type="button"
              onClick={handleCreateDistrict}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create</span>
            </button>
          </div>

          {/* List of current districts */}
          <div className="border border-slate-100 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3 pl-4">District Name</th>
                  <th className="p-3 text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-sans">
                {districts.map((d) => (
                  <tr key={d} className="hover:bg-slate-50/50">
                    <td className="p-3 pl-4 font-bold text-slate-800 capitalize flex items-center gap-2">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                      <span>{d}</span>
                    </td>
                    <td className="p-3 text-right pr-4">
                      {['mbarara', 'kampala', 'gulu', 'jinja'].includes(d.toLowerCase()) ? (
                        <span className="text-[10px] text-slate-400 font-semibold italic">System Default</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDeleteDistrict(d)}
                          className="p-1 text-slate-450 hover:text-rose-600 hover:bg-rose-50 rounded-md transition"
                          title={`Delete district ${d}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side / Bottom: Danger Zone */}
        <div id="settings-danger-panel" className="bg-white rounded-2xl border border-rose-100 hover:border-rose-200 transition-colors shadow-sm lg:col-span-12 p-6 space-y-5">
          <h3 className="font-bold text-rose-700 text-base flex items-center gap-2">
            <ShieldAlert className="w-5.1 h-5.1 text-rose-600" />
            <span>Emergency Danger Zone (Restore Defaults)</span>
          </h3>

          <p className="text-xs text-slate-500 leading-normal">
            Executing emergency system restores clears the current dataset modifications and replaces all columns in the <code className="font-mono bg-slate-50 px-1 py-0.5 text-slate-650 font-semibold border rounded text-[11px]">inventory_items</code> and <code className="font-mono bg-slate-50 px-1 py-0.5 text-slate-650 font-semibold border rounded text-[11px]">movement_logs</code> local persistence structures back to original high-fidelity starting sandbox demo values.
          </p>

          <div className="bg-rose-50/50 rounded-2xl p-4 border border-rose-100/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <label htmlFor="danger-restore-confirm-input" className="block text-slate-700 text-xs font-bold leading-normal">
                To confirm this, please type <span className="font-mono text-rose-600 bg-rose-50 border border-rose-100 rounded px-1.5 py-0.5 text-xs select-all">RESET SYSTEM</span> below:
              </label>
              <input
                id="danger-restore-confirm-input"
                type="text"
                className="w-full sm:w-64 bg-white border border-rose-200/80 rounded-lg py-1.5 px-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 font-mono tracking-widest text-center mt-2 uppercase"
                placeholder="RESET SYSTEM"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
              />
            </div>

            <button
              type="button"
              id="btn-settings-reset-system"
              disabled={!isResetEnabled}
              onClick={() => setIsResetConfirmOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-rose-600 active:bg-rose-800 text-white rounded-lg text-xs font-bold font-sans uppercase tracking-wider shadow-sm cursor-pointer transition-all shrink-0 select-none"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Full System Factory Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation of reset modal dialog */}
      <ConfirmModal
        idPrefix="restore-system"
        isOpen={isResetConfirmOpen}
        title="Confirm Factory Restore Ledger Defaults?"
        message="This operation instantly restores all inventory databases, logs, and layout assets down to pre-constructed sandbox baseline records. Any custom items, logs, or handoffs built during this session will be permanently erased."
        confirmText="Confirm Ledger Erase"
        cancelText="Cancel"
        onConfirm={() => {
          handleSystemRestore();
          setIsResetConfirmOpen(false);
        }}
        onClose={() => setIsResetConfirmOpen(false)}
        isDangerous={true}
      />
    </div>
  );
};
