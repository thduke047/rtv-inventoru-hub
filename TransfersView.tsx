/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ChevronRight,
  ArrowRight,
  MapPin,
  Trash2,
  Send,
  CheckCheck,
  Clock,
  RotateCcw,
  AlertCircle
} from 'lucide-react';
import { InventoryItem, ItemStatus } from './types';
import { ConfirmModal } from './ConfirmModal';

interface TransfersViewProps {
  items: InventoryItem[];
  onUpdateItems: (newItems: InventoryItem[]) => void;
  onAddLog: (item_id: string, action: any, details: string) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export const TransfersView: React.FC<TransfersViewProps> = ({
  items,
  onUpdateItems,
  onAddLog,
  addToast,
}) => {
  // Destination options
  const defaultDistricts = [
    'Kampala',
    'Jinja',
    'Gulu',
    'Mbale',
    'Arua',
    'Masaka',
    'Fort Portal',
    'Kabale',
  ];

  // Selection states
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [destinationDistrict, setDestinationDistrict] = useState(defaultDistricts[0]);
  const [isTransferConfirmOpen, setIsTransferConfirmOpen] = useState(false);

  // Filter items available for transfer from Mbarara store
  const availableInMbarara = items.filter(
    item =>
      item.district.trim().toLowerCase() === 'mbarara' &&
      item.status === 'available'
  );

  // Items currently pending-transfer
  const pendingTransfers = items.filter(item => item.status === 'pending-transfer');

  // Toggle selection on checkbox click
  const handleCheckboxToggle = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Toggle select all available
  const handleToggleAll = () => {
    if (selectedIds.length === availableInMbarara.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(availableInMbarara.map(item => item.id));
    }
  };

  // Remove single selected item from checklist
  const handleRemoveSelection = (id: string) => {
    setSelectedIds(prev => prev.filter(item => item !== id));
  };

  // Execute actual transfer
  const handleExecuteTransfer = () => {
    if (selectedIds.length === 0) {
      addToast('Please select at least one available item to transfer.', 'error');
      return;
    }

    if (!destinationDistrict) {
      addToast('Please select a valid destination district.', 'error');
      return;
    }

    const itemsToTransfer = items.filter(item => selectedIds.includes(item.id));
    
    // Update items list inside state
    const updatedItems = items.map(item => {
      if (selectedIds.includes(item.id)) {
        return {
          ...item,
          status: 'pending-transfer' as ItemStatus,
          district: destinationDistrict, // set final destination district
          assigned: null, // clear handoff assignment field
          last_update: new Date().toISOString(),
        };
      }
      return item;
    });

    onUpdateItems(updatedItems);

    // Audit Log for each item transferred
    itemsToTransfer.forEach(item => {
      onAddLog(
        item.id,
        'transfer_initiated',
        `Transfer initiated from Central Warehouse to ${destinationDistrict} district. Status set to pending-transfer.`
      );
    });

    addToast(`Successfully dispatched ${selectedIds.length} assets to ${destinationDistrict}.`, 'success');
    setSelectedIds([]); // clear chosen list
  };

  // Admin approval helper - receive and mark as available in destination district!
  const handleApproveReceive = (item: InventoryItem) => {
    const updated = items.map(i => {
      if (i.id === item.id) {
        return {
          ...i,
          status: 'available' as ItemStatus, // resolves transit state to available
          last_update: new Date().toISOString(),
        };
      }
      return i;
    });

    onUpdateItems(updated);
    onAddLog(
      item.id,
      'update',
      `Transfer completed. Assets received and approved at ${item.district} district. Status set to available.`
    );
    addToast(`Approved receipt of asset ${item.id} in ${item.district}.`, 'success');
  };

  // Admin reclaim helper - reject and pull back to Central Warehouse!
  const handleRevertTransit = (item: InventoryItem) => {
    const updated = items.map(i => {
      if (i.id === item.id) {
        return {
          ...i,
          status: 'available' as ItemStatus,
          district: 'mbarara',
          last_update: new Date().toISOString(),
        };
      }
      return i;
    });

    onUpdateItems(updated);
    onAddLog(
      item.id,
      'transfer_reversed',
      `Transit reclaimed in Central Warehouse. Dispatched shipment to ${item.district} cancelled by Admin.`
    );
    addToast(`Reclaimed asset ${item.id} safely back to Central Warehouse.`, 'success');
  };

  return (
    <div id="transfers-view" className="space-y-8 animate-fade-in">
      {/* Title Header area */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Transfers</h1>
        <p className="text-slate-500 text-sm mt-1">Initiate and authorize movement of available devices from Central Warehouse to regional districts.</p>
      </div>

      {/* Main Split Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Logistics Picker: Available in Central Warehouse */}
        <div id="mbarara-store-panel" className="bg-white rounded-2xl border border-slate-100 shadow-sm lg:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                <span>Central Warehouse (Source)</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-1 font-sans">Only items with state 'Available' are eligible for dispatch.</p>
            </div>

            {availableInMbarara.length > 0 && (
              <button
                type="button"
                id="btn-select-all-mbarara"
                onClick={handleToggleAll}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
              >
                {selectedIds.length === availableInMbarara.length ? 'Deselect All' : 'Select All Available'}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-100">
                  <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest w-12">&nbsp;</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">ID</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Asset Name</th>
                  <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-55">
                {availableInMbarara.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-slate-400">
                      No available assets currently located in Central Warehouse.
                    </td>
                  </tr>
                ) : (
                  availableInMbarara.map(item => {
                    const isChecked = selectedIds.includes(item.id);
                    return (
                      <tr
                        key={item.id}
                        id={`available-row-${item.id}`}
                        onClick={() => handleCheckboxToggle(item.id)}
                        className={`cursor-pointer hover:bg-slate-50/50 transition-colors ${isChecked ? 'bg-blue-105/20' : ''}`}
                      >
                        <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            id={`trans-check-${item.id}`}
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleCheckboxToggle(item.id)}
                            className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                          />
                        </td>
                        <td className="px-6 py-4 font-mono text-xs font-semibold text-blue-600 whitespace-nowrap">{item.id}</td>
                        <td className="px-6 py-4 font-medium text-slate-800">{item.name}</td>
                        <td className="px-6 py-4 text-slate-500 whitespace-nowrap">{item.type}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Logistics actions: Destination details */}
        <div id="transfer-action-panel" className="bg-white rounded-2xl border border-slate-100 shadow-sm lg:col-span-5 p-6 space-y-6 sticky top-24">
          <h3 className="font-bold text-slate-900 text-base">Shipment Configuration</h3>
          
          {/* Selected counts */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
              <span>Dispatched Queue</span>
              <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-[10px]">{selectedIds.length} items</span>
            </div>

            {selectedIds.length === 0 ? (
              <p className="text-slate-400 text-xs py-4 text-center">Select available assets in the left panel list to queue them for transit dispatch.</p>
            ) : (
              <div id="transfer-selection-list" className="max-h-36 overflow-y-auto space-y-2 divide-y divide-slate-100 pr-1">
                {items
                  .filter(i => selectedIds.includes(i.id))
                  .map(item => (
                    <div key={item.id} id={`selected-badge-${item.id}`} className="flex items-center justify-between pt-2 text-xs font-sans">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-600">{item.id}</span>
                        <span className="text-slate-600 font-medium truncate max-w-[150px]">{item.name}</span>
                      </div>
                      <button
                        type="button"
                        id={`btn-unselect-${item.id}`}
                        onClick={() => handleRemoveSelection(item.id)}
                        className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-full p-0.5 transition-colors cursor-pointer"
                        title="Remove selection"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {/* Destination Selector */}
            <div>
              <label htmlFor="select-to-district" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Destination District Location</span>
              </label>
              <select
                id="select-to-district"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3.5 text-slate-700 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold capitalize"
                value={destinationDistrict}
                onChange={(e) => setDestinationDistrict(e.target.value)}
              >
                {defaultDistricts.map(dist => (
                  <option key={dist} value={dist} className="capitalize">{dist} Regional Office</option>
                ))}
              </select>
            </div>

            {/* Execute Button */}
            <button
               type="button"
               id="btn-trigger-transfer"
               disabled={selectedIds.length === 0}
               onClick={() => setIsTransferConfirmOpen(true)}
               className="w-full inline-flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg shadow-lg shadow-blue-500/10 font-bold transition-all text-xs uppercase tracking-wider cursor-pointer"
            >
              <Send className="w-4.5 h-4.5" />
              <span>Initiate Dispatch Shipment</span>
            </button>
          </div>
        </div>
      </div>

      {/* Transit Logs & Management (Below Panel) */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Clock className="w-5 h-5 text-purple-600" />
            <span>Active Shipments In Transit</span>
          </h3>
          <p className="text-[11px] text-slate-400 mt-1 font-sans">Audit active deployments heading to districts. Administrators can approve receipt or reclaim canceled transit routes here.</p>
        </div>

        <div className="overflow-x-auto min-w-full">
          <table id="transfers-transit-table" className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100">
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Asset ID</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Asset Name</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">From</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">To Regional Range</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Status Badges</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Modified At</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Super Admin Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-55">
              {pendingTransfers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-400">
                    No active shipments moving between districts currently.
                  </td>
                </tr>
              ) : (
                pendingTransfers.map(item => (
                  <tr key={item.id} id={`transit-row-${item.id}`} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-blue-600 whitespace-nowrap">{item.id}</td>
                    <td className="px-6 py-4 font-medium text-slate-800">{item.name}</td>
                    <td className="px-6 py-4 text-slate-500 font-medium font-sans">Central Warehouse</td>
                    <td className="px-6 py-4 font-medium text-slate-800 capitalize flex items-center gap-1.5 whitespace-nowrap">
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.district}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border border-purple-100 bg-purple-50 text-purple-700">
                        <Send className="w-3 h-3 text-purple-500" />
                        In Transit
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-400 whitespace-nowrap">
                      {new Date(item.last_update).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {/* Cancel Transit reclaim */}
                        <button
                          type="button"
                          id={`btn-revert-transit-${item.id}`}
                          onClick={() => handleRevertTransit(item)}
                          className="px-3 py-1.5 border border-slate-200 hover:border-slate-300 hover:bg-slate-100 text-slate-650 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                          title="Recall asset back to available in Central Warehouse"
                        >
                          <RotateCcw className="w-3 h-3 text-slate-500" />
                          <span>Recall</span>
                        </button>

                        {/* Approve completion */}
                        <button
                          type="button"
                          id={`btn-approve-destination-${item.id}`}
                          onClick={() => handleApproveReceive(item)}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm shadow-blue-600/10 transition-colors cursor-pointer inline-flex items-center gap-1"
                          title="Confirm receipt of asset at destination office"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Delivered</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Dialog prior to Initiating Transfer */}
      <ConfirmModal
        idPrefix="initiate-transit"
        isOpen={isTransferConfirmOpen}
        title="Confirm Shipment Transit Dispatch"
        message={`You are planning to dispatch ${selectedIds.length} device(s) from the Central Warehouse to the ${destinationDistrict?.toUpperCase()} regional scope. Their assignment parameters will be cleared and statuses updated to pending-transfer.`}
        confirmText="Approve Logistics Dispatch"
        cancelText="Cancel"
        onConfirm={() => {
          handleExecuteTransfer();
          setIsTransferConfirmOpen(false);
        }}
        onClose={() => setIsTransferConfirmOpen(false)}
      />
    </div>
  );
};
