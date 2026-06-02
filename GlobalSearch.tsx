/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Boxes,
  History,
  Users,
  CornerDownRight,
  MapPin,
  Tag,
  Shield,
  Clock,
  ExternalLink,
  Laptop,
  Smartphone,
  Plug,
  Briefcase,
  Battery,
  HelpCircle,
  Mail,
  UserCheck,
  Activity,
  CheckCircle,
  FileText
} from 'lucide-react';
import { InventoryItem, MovementLog, User, UserRole } from './types';
import { getUsers } from '../db';

interface GlobalSearchProps {
  items: InventoryItem[];
  logs: MovementLog[];
  onNavigateToTab: (tab: string) => void;
  addToast: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

type SearchResultItem = 
  | { type: 'item'; data: InventoryItem }
  | { type: 'log'; data: MovementLog }
  | { type: 'user'; data: User };

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  items,
  logs,
  onNavigateToTab,
  addToast
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState<SearchResultItem | null>(null);
  const [users, setUsers] = useState<User[]>([]);

  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Load users periodically or on focus to stay perfectly in dynamic sync
  const reloadUsers = () => {
    setUsers(getUsers());
  };

  useEffect(() => {
    reloadUsers();
    
    // Subscribe to DB update events to reload user registers
    const handleUpdate = () => {
      reloadUsers();
    };
    window.addEventListener('rtv_db_update', handleUpdate);
    return () => window.removeEventListener('rtv_db_update', handleUpdate);
  }, []);

  // Listen to outside clicks to close the dropdown
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const clearSearch = () => {
    setSearchTerm('');
    setIsOpen(false);
  };

  const normalizedQuery = searchTerm.trim().toLowerCase();

  // Search filter logic
  let matchedItems: InventoryItem[] = [];
  let matchedLogs: MovementLog[] = [];
  let matchedUsers: User[] = [];

  if (normalizedQuery.length >= 1) {
    matchedItems = items.filter(
      item =>
        item.id.toLowerCase().includes(normalizedQuery) ||
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.district.toLowerCase().includes(normalizedQuery) ||
        item.type.toLowerCase().includes(normalizedQuery)
    );

    matchedLogs = logs.filter(
      log =>
        log.id.toLowerCase().includes(normalizedQuery) ||
        log.item_id.toLowerCase().includes(normalizedQuery) ||
        log.action.toLowerCase().includes(normalizedQuery) ||
        log.details.toLowerCase().includes(normalizedQuery) ||
        log.actor.toLowerCase().includes(normalizedQuery)
    );

    matchedUsers = users.filter(
      user =>
        user.id.toLowerCase().includes(normalizedQuery) ||
        user.username.toLowerCase().includes(normalizedQuery) ||
        user.email.toLowerCase().includes(normalizedQuery) ||
        user.role.toLowerCase().includes(normalizedQuery)
    );
  }

  const hasResults = matchedItems.length > 0 || matchedLogs.length > 0 || matchedUsers.length > 0;

  // Maximum showing count limit per section
  const limit = 4;
  const showingItems = matchedItems.slice(0, limit);
  const showingLogs = matchedLogs.slice(0, limit);
  const showingUsers = matchedUsers.slice(0, limit);

  // Status Style Maps
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'in-use':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'pending-approval':
        return 'bg-indigo-50 text-indigo-750 border-indigo-200';
      case 'maintenance':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'retired':
        return 'bg-slate-50 text-slate-500 border-slate-205';
      case 'pending-transfer':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'Super Admin':
        return 'bg-teal-50 text-teal-800 border-teal-200';
      case 'Admin':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Supervisor':
        return 'bg-purple-50 text-purple-850 border-purple-200';
      case 'Data Collector':
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  const getItemTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'tablet':
        return <Laptop className="w-3.5 h-3.5 text-blue-500" />;
      case 'phone':
        return <Smartphone className="w-3.5 h-3.5 text-blue-500" />;
      case 'charger':
        return <Plug className="w-3.5 h-3.5 text-blue-500" />;
      case 'bag':
        return <Briefcase className="w-3.5 h-3.5 text-blue-500" />;
      case 'power-bank':
        return <Battery className="w-3.5 h-3.5 text-blue-500" />;
      default:
        return <HelpCircle className="w-3.5 h-3.5 text-blue-500" />;
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const handleSelectItem = (item: SearchResultItem) => {
    setSelectedEntity(item);
    setIsOpen(false);
  };

  const handleJumpToTab = (tab: string) => {
    onNavigateToTab(tab);
    setSelectedEntity(null);
    setSearchTerm('');
    addToast(`Navigated directly to ${tab.toUpperCase()} interface.`, 'info');
  };

  return (
    <div ref={searchContainerRef} className="relative w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg z-40">
      
      {/* 1. Integrated Search input bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
        <input
          type="text"
          className="w-full bg-slate-50 border border-slate-205 focus:border-blue-500 focus:bg-white rounded-xl py-2 pl-10 pr-9 text-xs font-medium placeholder:text-slate-400 text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all font-sans shadow-inner shadow-slate-100"
          placeholder="Look up Items, Logs, Users by ID or name..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            reloadUsers();
            if (searchTerm.trim().length >= 1) {
              setIsOpen(true);
            }
          }}
        />
        {searchTerm && (
          <button
            type="button"
            onClick={clearSearch}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 2. Interactive Dropdown results list panel */}
      {isOpen && normalizedQuery.length >= 1 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200/90 rounded-2xl shadow-2xl overflow-hidden max-h-[500px] overflow-y-auto animate-in fade-in duration-100 select-none">
          
          {hasResults ? (
            <div className="divide-y divide-slate-100">
              
              {/* Category: Items */}
              {showingItems.length > 0 && (
                <div className="p-3">
                  <div className="flex items-center justify-between px-3 py-1 mb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                    <span className="flex items-center gap-1">
                      <Boxes className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Assets & Inventory ({matchedItems.length})</span>
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {showingItems.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleSelectItem({ type: 'item', data: item })}
                        className="flex items-center justify-between p-2 px-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100 cursor-pointer transition text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="font-mono text-xs font-bold text-indigo-650 uppercase leading-none">{item.id}</span>
                            <span className="truncate text-xs font-bold text-slate-800 tracking-tight leading-none">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold uppercase leading-none">
                            <span className="flex items-center gap-0.5">
                              {getItemTypeIcon(item.type)}
                              <span>{item.type}</span>
                            </span>
                            <span>&bull;</span>
                            <span className="flex items-center gap-0.5">
                              <MapPin className="w-3 h-3 text-slate-350" />
                              <span>{item.district}</span>
                            </span>
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border shrink-0 ${getStatusBadge(item.status)}`}>
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Category: Logs */}
              {showingLogs.length > 0 && (
                <div className="p-3">
                  <div className="flex items-center justify-between px-3 py-1 mb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                    <span className="flex items-center gap-1">
                      <History className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Audit Logistics Logs ({matchedLogs.length})</span>
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {showingLogs.map((log) => (
                      <div
                        key={log.id}
                        onClick={() => handleSelectItem({ type: 'log', data: log })}
                        className="p-2 px-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100 cursor-pointer transition text-left"
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-550 uppercase leading-none">{log.id}</span>
                            <span className="font-mono text-[10px] text-blue-600 font-bold bg-blue-50/50 px-1.5 py-0.2 rounded border border-blue-100">{log.item_id}</span>
                          </div>
                          <span className="text-[10px] font-bold text-slate-400 font-mono">{formatTime(log.timestamp)}</span>
                        </div>
                        <div className="text-[11px] text-slate-600 truncate max-w-full font-sans tracking-tight">
                          {log.details}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Category: Users */}
              {showingUsers.length > 0 && (
                <div className="p-3">
                  <div className="flex items-center justify-between px-3 py-1 mb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-indigo-500" />
                      <span>User Directories ({matchedUsers.length})</span>
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {showingUsers.map((user) => (
                      <div
                        key={user.id}
                        onClick={() => handleSelectItem({ type: 'user', data: user })}
                        className="flex items-center justify-between p-2 px-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100 cursor-pointer transition text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
                            <span>{user.username}</span>
                            <span className="text-[10px] text-slate-400 font-medium font-mono">({user.id})</span>
                          </p>
                          <p className="text-[10px] text-slate-450 truncate font-mono">{user.email}</p>
                        </div>
                        <span className={`px-2 py-0.5 border text-[9px] font-bold rounded-full ${getRoleBadge(user.role)}`}>
                          {user.role}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="p-10 text-center select-none">
              <Search className="w-10 h-10 text-slate-300 mx-auto mb-2.5 animate-pulse" />
              <p className="text-sm font-bold text-slate-700">No matching indexes found</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">Double check your query parameters or ID formatting criteria.</p>
            </div>
          )}

          {/* Footer info label */}
          <div className="bg-slate-50 border-t border-slate-100 py-2.5 px-4 text-center text-[10px] text-slate-400 font-bold select-none tracking-tight">
            Use keys to probe ledger data instantly. Click any result to view details diagnostics.
          </div>
        </div>
      )}

      {/* 3. Global details diagnostic lookup Modal */}
      {selectedEntity && (
        <div id="global-lookup-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setSelectedEntity(null)} />
          
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-100 space-y-5 select-text">
            
            {/* Header section with category name */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg shrink-0">
                  {selectedEntity.type === 'item' && <Boxes className="w-4 h-4" />}
                  {selectedEntity.type === 'log' && <History className="w-4 h-4" />}
                  {selectedEntity.type === 'user' && <Users className="w-4 h-4" />}
                </span>
                <div>
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest leading-none">Global Diagnostics Lookup</p>
                  <h3 className="font-extrabold text-slate-900 text-sm mt-0.5 leading-none">
                    {selectedEntity.type === 'item' && 'Asset Inventory Card'}
                    {selectedEntity.type === 'log' && 'Logistics Audit Ledger Record'}
                    {selectedEntity.type === 'user' && 'User Account Profile'}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedEntity(null)}
                className="p-1 hover:bg-slate-150 text-slate-400 hover:text-slate-650 rounded-lg transition"
              >
                <X className="w-4.5 h-4.5 animate-fade-in" />
              </button>
            </div>

            {/* Entity-specific structured specifications */}
            <div className="space-y-4 text-xs font-sans">
              
              {/* Profile Details for: INVENTORY ITEM */}
              {selectedEntity.type === 'item' && (
                <div className="space-y-3.5">
                  <div className="bg-slate-50/50 p-4 border border-slate-150 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-widest font-mono">Asset ID</span>
                      <strong className="text-sm font-extrabold text-slate-900 font-mono uppercase">{selectedEntity.data.id}</strong>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-120 pt-2">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-widest">Asset Name</span>
                      <strong className="text-slate-850 font-bold">{selectedEntity.data.name}</strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 border border-slate-100 rounded-xl">
                      <span className="text-[10px] block font-extrabold uppercase text-slate-400 tracking-wider mb-1">Status</span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getStatusBadge(selectedEntity.data.status)}`}>
                        {selectedEntity.data.status}
                      </span>
                    </div>

                    <div className="p-3 border border-slate-100 rounded-xl">
                      <span className="text-[10px] block font-extrabold uppercase text-slate-400 tracking-wider mb-1">Equipment Type</span>
                      <span className="font-semibold text-slate-800 capitalize flex items-center gap-1">
                        {getItemTypeIcon(selectedEntity.data.type)}
                        <span>{selectedEntity.data.type}</span>
                      </span>
                    </div>

                    <div className="p-3 border border-slate-100 rounded-xl">
                      <span className="text-[10px] block font-extrabold uppercase text-slate-400 tracking-wider mb-1 text-slate-400">Warehouse Location</span>
                      <span className="font-semibold text-slate-850 flex items-center gap-1 capitalize">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>{selectedEntity.data.district}</span>
                      </span>
                    </div>

                    <div className="p-3 border border-slate-100 rounded-xl">
                      <span className="text-[10px] block font-extrabold uppercase text-slate-400 tracking-wider mb-1 text-slate-400">Custodian assignment</span>
                      <span className="font-semibold text-slate-850 truncate max-w-full">
                        {selectedEntity.data.assigned || <span className="text-slate-400 font-normal italic">Storage stock</span>}
                      </span>
                    </div>
                  </div>

                  {/* Notes specifications section */}
                  <div className="space-y-1.5 p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[10px] text-slate-400 block font-black uppercase tracking-wider font-mono">Staff Diagnostics & Notes:</span>
                    <p className="text-slate-600 block leading-relaxed italic">{selectedEntity.data.notes || 'No remarks recorded.'}</p>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold px-1 font-mono">
                    <span>Last system modification:</span>
                    <span>{formatTime(selectedEntity.data.last_update)}</span>
                  </div>

                  {/* Redirection Panel button */}
                  <button
                    type="button"
                    onClick={() => handleJumpToTab('inventory')}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-md shadow-blue-500/10 hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Central Inventory Ledger</span>
                  </button>
                </div>
              )}

              {/* Profile Details for: MOVEMENT LOG */}
              {selectedEntity.type === 'log' && (
                <div className="space-y-3.5 font-sans">
                  <div className="bg-slate-50/50 p-4 border border-slate-150 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-widest font-mono">Log ID</span>
                      <strong className="text-sm font-extrabold text-slate-900 font-mono uppercase">{selectedEntity.data.id}</strong>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-120 pt-2">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-widest font-mono">Asset Reference</span>
                      <strong className="text-indigo-650 font-extrabold font-mono uppercase bg-indigo-50/50 px-2 py-0.5 border border-indigo-100 rounded">{selectedEntity.data.item_id}</strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs leading-none">
                    <div className="p-3 border border-slate-100 rounded-xl">
                      <span className="text-[10px] block font-extrabold uppercase text-slate-400 tracking-wider mb-1.5">Action Code</span>
                      <span className="font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded border border-slate-205 text-[10px] uppercase">{selectedEntity.data.action}</span>
                    </div>

                    <div className="p-3 border border-slate-100 rounded-xl">
                      <span className="text-[10px] block font-extrabold uppercase text-slate-400 tracking-wider mb-1.5">Executed By</span>
                      <span className="font-bold text-slate-850 flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-blue-500" />
                        <span>{selectedEntity.data.actor}</span>
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 p-3.5 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-[10px] text-slate-400 block font-black uppercase tracking-wider font-mono">Ledger Entry Description:</span>
                    <p className="text-slate-650 block leading-relaxed font-medium">{selectedEntity.data.details}</p>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-450 font-bold px-1 font-mono">
                    <span>Transaction timestamp:</span>
                    <span>{formatTime(selectedEntity.data.timestamp)}</span>
                  </div>

                  {/* Link action */}
                  <button
                    type="button"
                    onClick={() => handleJumpToTab('audit')}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-md shadow-blue-500/10 hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Archive Audit Logs</span>
                  </button>
                </div>
              )}

              {/* Profile Details for: USER PROFILE */}
              {selectedEntity.type === 'user' && (
                <div className="space-y-3.5 font-sans">
                  <div className="bg-slate-50/50 p-4 border border-slate-150 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-widest font-mono">User ID</span>
                      <strong className="text-sm font-extrabold text-slate-900 font-mono uppercase">{selectedEntity.data.id}</strong>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-120 pt-2">
                      <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-widest">Full Name</span>
                      <strong className="text-slate-850 font-bold">{selectedEntity.data.username}</strong>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 border border-slate-100 rounded-xl">
                      <span className="text-[10px] block font-extrabold uppercase text-slate-400 tracking-wider mb-1">Position / Role</span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border capitalize leading-none ${getRoleBadge(selectedEntity.data.role)}`}>
                        {selectedEntity.data.role}
                      </span>
                    </div>

                    <div className="p-3 border border-slate-100 rounded-xl min-w-0">
                      <span className="text-[10px] block font-extrabold uppercase text-slate-400 tracking-wider mb-1">Inquiries email</span>
                      <span className="text-slate-705 font-bold truncate max-w-full block flex items-center gap-1 font-mono tracking-tight lowercase">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{selectedEntity.data.email}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold px-1 font-mono">
                    <span>Officer Registration Timestamp:</span>
                    <span>{formatTime(selectedEntity.data.created_at)}</span>
                  </div>

                  {/* Redirection panel */}
                  <button
                    type="button"
                    onClick={() => handleJumpToTab('users')}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-md shadow-blue-500/10 hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open User Management Console</span>
                  </button>
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
};
