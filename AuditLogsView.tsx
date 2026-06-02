/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  History,
  Search,
  RotateCcw,
  AlertTriangle,
  HelpCircle,
  FileText
} from 'lucide-react';
import { MovementLog, InventoryItem, ItemStatus, UserSession } from './types';

interface AuditLogsViewProps {
  session: UserSession;
  logs: MovementLog[];
  items: InventoryItem[];
  onUpdateItems: (newItems: InventoryItem[]) => void;
  onAddLog: (item_id: string, action: any, details: string) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
}

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({
  session,
  logs,
  items,
  onUpdateItems,
  onAddLog,
  addToast,
}) => {
  // Query Searches
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('all');

  // Format Helper for timestamps
  const formatTimeFull = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  // Reversal handler for specific action logs
  const handleReverseAction = (log: MovementLog) => {
    // Role permissions check
    if (session.role === 'Admin' && log.actor !== session.username) {
      addToast(`Security Block: Admins can only rollback actions they initiated themselves. You cannot rollback operations performed by ${log.actor}.`, 'error');
      return;
    }

    const targetItemId = log.item_id;

    // 1. Verify item still exists in active registry
    const targetItem = items.find(i => i.id === targetItemId);
    if (!targetItem) {
      addToast(`Reversal block: Item ${targetItemId} was deleted permanently from system registry.`, 'error');
      return;
    }

    // 2. Perform action reversal if permissible
    if (log.action === 'transfer_initiated') {
      // Revert status to available, district to mbarara, assigned to null, log transfer_reversed
      const updated = items.map(item => {
        if (item.id === targetItemId) {
          return {
            ...item,
            status: 'available' as ItemStatus,
            district: 'mbarara',
            assigned: null,
            last_update: new Date().toISOString(),
          };
        }
        return item;
      });

      onUpdateItems(updated);
      onAddLog(
        targetItemId,
        'transfer_reversed',
        `Transit Dispatch reversed via Audit log reclaiming. Returned to Mbarara as available. (Trigger: reverse ${log.id})`
      );
      addToast(`Dispatched shipment of ${targetItemId} canceled and recalled back to Mbarara.`, 'success');

    } else if (log.action === 'assignment') {
      // Revert status to available, assigned to null, log assignment_reversed
      const updated = items.map(item => {
        if (item.id === targetItemId) {
          return {
            ...item,
            status: 'available' as ItemStatus,
            assigned: null,
            last_update: new Date().toISOString(),
          };
        }
        return item;
      });

      onUpdateItems(updated);
      onAddLog(
        targetItemId,
        'assignment_reversed',
        `Asset assignment revoked via Audit log reclaiming. Status set to available. (Trigger: reverse ${log.id})`
      );
      addToast(`Successfully revoked active officer assignment parameters for asset ${targetItemId}.`, 'success');

    } else {
      // For creation, update, deletion etc, show an error that reversal is not possible.
      addToast(`Reversal failed: Action type '${log.action.replace(/_/g, ' ')}' is non-reclaimable.`, 'error');
    }
  };

  // Searches & Filter logic
  const filteredLogs = logs.filter(log => {
    const matchSearch =
      log.item_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.actor.toLowerCase().includes(searchTerm.toLowerCase());

    const matchAction =
      actionFilter === 'all' ||
      log.action === actionFilter ||
      (actionFilter === 'assignment' && (log.action === 'assignment' || log.action === 'assignment_reversed'));

    return matchSearch && matchAction;
  });

  const actionBadges: Record<string, { bg: string; text: string }> = {
    creation: { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', text: 'Asset Added' },
    update: { bg: 'bg-sky-100 text-sky-850 border-sky-200', text: 'System Update' },
    deletion: { bg: 'bg-rose-100 text-rose-800 border-rose-200', text: 'Asset Deleted' },
    transfer_initiated: { bg: 'bg-purple-100 text-purple-800 border-purple-200', text: 'Dispatch Sent' },
    transfer_reversed: { bg: 'bg-orange-100 text-orange-800 border-orange-200', text: 'Dispatch Recalled' },
    assignment: { bg: 'bg-blue-100 text-blue-700 border-blue-200', text: 'Assigned' },
    assignment_reversed: { bg: 'bg-amber-100 text-amber-800 border-amber-205', text: 'Assignment Revoked' },
    status_reversal: { bg: 'bg-slate-150 text-slate-800 border-slate-300', text: 'Status Reversal' },
  };

  return (
    <div id="audit-logs-view" className="space-y-6 animate-fade-in">
      {/* Page Title & description header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Movement Logs & Auditing</h1>
          <p className="text-slate-500 text-sm mt-1">Unified secure log recording device events, transfers, creation histories, and ledger details.</p>
        </div>
      </div>

      {/* Warnings / Reversal Hints banner */}
      <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-100/50 flex items-start gap-3.5 text-sm">
        <HelpCircle className="w-5.5 h-5.5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-blue-950">Super Admin Action Reclaim Ledger</p>
          <p className="text-blue-600 mt-1 leading-relaxed text-xs">
            Using the roll-back button (<RotateCcw className="w-3.5 h-3.5 inline text-blue-500" />), Super Admins can reverse former shipments ('transfer_initiated') or assigned devices ('assignment') to restore safety parameters instantly. Other basic logger changes are read-only.
          </p>
        </div>
      </div>

      {/* Searches & Filters section */}
      <div id="audit-filters" className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        {/* Search Input bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
          <input
            id="audit-search-input"
            type="text"
            className="w-full bg-slate-50 border border-slate-250 rounded-lg py-1.5 pl-9 pr-4 text-slate-750 text-sm placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans"
            placeholder="Search logs by ID, keywords, user or item key..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Dropdown Audit type Selector */}
        <div>
          <select
            id="audit-filter-action"
            className="w-full bg-slate-50 border border-slate-250 rounded-lg py-1.5 px-3.5 text-slate-650 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="all">Logging operations: Show All Logs</option>
            <option value="creation">Assets Registry Creation</option>
            <option value="update">Assets Informational Updates</option>
            <option value="deletion">Permanent Item Deletions</option>
            <option value="transfer_initiated">Outgoing Transfers (Dispatches)</option>
            <option value="assignment">Assignment Operations (Handover)</option>
            <option value="status_reversal">Quick Status Toggles</option>
          </select>
        </div>
      </div>

      {/* Audit logs Table Display */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto min-w-full">
          <table id="audit-logs-ledger-table" className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100">
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest w-48">Timestamp Ledger</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest w-24">Log ID</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Admin User</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Action badge</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Item ID</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Operation details</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Reclaim</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-55">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    No matching audit log entries registered in current session view.
                  </td>
                </tr>
              ) : (
                filteredLogs.map(log => {
                  const badge = actionBadges[log.action] || { bg: 'bg-slate-100 text-slate-800 border-slate-200', text: log.action };
                  const canReverse = log.action === 'transfer_initiated' || log.action === 'assignment' || log.action === 'assignment_transfer';
                  const isActorSelf = log.actor === session.username;
                  const isReversalPermitted = session.role === 'Super Admin' || (session.role === 'Admin' && isActorSelf);
                  
                  return (
                    <tr key={log.id} id={`audit-row-${log.id}`} className="hover:bg-slate-50/40 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs text-slate-500 whitespace-nowrap">{formatTimeFull(log.timestamp)}</td>
                      <td className="px-6 py-4 font-mono font-bold text-slate-400 text-xs whitespace-nowrap">{log.id}</td>
                      <td className="px-6 py-4 font-medium text-slate-850 whitespace-nowrap">{log.actor}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10.5px] font-bold border ${badge.bg}`}>
                          {badge.text}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-blue-600 whitespace-nowrap">{log.item_id}</td>
                      <td className="px-6 py-4 text-slate-600 font-medium" title={log.details}>
                        {log.details}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        {canReverse ? (
                          isReversalPermitted ? (
                            <button
                              type="button"
                              id={`btn-audit-reverse-${log.id}`}
                              onClick={() => handleReverseAction(log)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 hover:bg-rose-100/50 rounded-lg border border-rose-150 bg-rose-50/40 text-rose-650 hover:text-rose-700 font-bold text-xs cursor-pointer transition-all active:scale-95"
                              title="Reverse this action parameters instantly"
                            >
                              <RotateCcw className="w-3 h-3 text-red-500" />
                              <span>Rollback</span>
                            </button>
                          ) : (
                            <span
                              id={`rollback-protected-hint-${log.id}`}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-slate-50 border border-slate-150 rounded-lg text-[10px] text-slate-400 font-bold select-none cursor-not-allowed"
                              title={`Only Super Admins, or the original actor (${log.actor}), can rollback this action.`}
                            >
                              <RotateCcw className="w-3 h-3 text-slate-300" />
                              <span>Protected</span>
                            </span>
                          )
                        ) : (
                          <span
                            id={`no-reverse-hint-${log.id}`}
                            className="text-[10px] text-slate-300 font-semibold italic select-none"
                            title="This creation, delete, or baseline edit cannot be rolled back from the historical ledger directly."
                          >
                            Read Only
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info counts */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium select-none">
          <span>Active ledger logs displayed: {filteredLogs.length} of {logs.length} system audits</span>
          <span className="flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Administrative records permanently archived.</span>
        </div>
      </div>
    </div>
  );
};
