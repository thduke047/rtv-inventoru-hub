/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Gauge,
  Boxes,
  ArrowLeftRight,
  BarChart3,
  ShieldAlert,
  Settings,
  LogOut,
  Shield,
  Menu,
  X,
  Users,
  Layers
} from 'lucide-react';
import { UserSession } from './types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  session: UserSession;
  onLogout: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  session,
  onLogout,
  isMobileOpen,
  setIsMobileOpen,
}) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <Gauge className="w-5 h-5" />, roles: ['Super Admin', 'Admin', 'Supervisor'] },
    { id: 'inventory', label: 'Inventory', icon: <Boxes className="w-5 h-5" />, roles: ['Super Admin', 'Admin', 'Supervisor'] },
    { id: 'transfers', label: 'Transfers', icon: <ArrowLeftRight className="w-5 h-5" />, roles: ['Super Admin', 'Admin'] },
    { id: 'reports', label: 'Reports & Exports', icon: <BarChart3 className="w-5 h-5" />, roles: ['Super Admin', 'Admin', 'Supervisor'] },
    { id: 'audit', label: 'Audit Logs', icon: <ShieldAlert className="w-5 h-5" />, roles: ['Super Admin', 'Admin'] },
    { id: 'users', label: 'User Management', icon: <Users className="w-5 h-5" />, roles: ['Super Admin', 'Admin'] },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" />, roles: ['Super Admin', 'Admin'] },
  ].filter(item => item.roles.includes(session.role));

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B3C33] text-emerald-200 shadow-xl overflow-hidden">
      {/* Brand Header */}
      <div className="flex flex-col gap-2 px-6 py-6 border-b border-[#082C25] shrink-0">
        <div className="flex items-center gap-3">
          <img src="/rtv-logo.svg" alt="RTV logo" className="h-12 w-auto" />
          <div>
            <div className="text-white text-lg font-extrabold">RTV Inventory Hub</div>
            <div className="text-[10px] text-emerald-450 uppercase tracking-widest font-bold font-mono">Hub Controller</div>
          </div>
        </div>
        <div className="flex items-center justify-end mt-1">
          <span id="sidebar-role-badge" className="text-[9px] bg-emerald-900/60 text-emerald-300 font-extrabold border border-emerald-800/80 px-2.5 py-0.5 rounded-md uppercase tracking-wider">{session.role}</span>
        </div>
      </div>

      {/* User Information */}
      <div className="px-6 py-4 border-b border-[#082C25] bg-black/10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-800/80 border border-emerald-700 flex items-center justify-center text-xs font-bold text-white capitalize select-none">
            {session.username?.charAt(0) || 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-white truncate">{session.username}</p>
            <p className="text-[10px] text-emerald-400 font-semibold tracking-wider font-mono">{session.email}</p>
          </div>
        </div>
      </div>

      {/* Navigation list */}
      <nav id="sidebar-nav" className="flex-1 py-4 space-y-1 overflow-y-auto">
        <div className="px-6 py-2 text-[10px] uppercase tracking-widest text-[#7BB8AC]/70 font-bold select-none">Main Operations</div>
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setIsMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-6 py-3 text-sm font-semibold transition-all group ${
                isActive
                  ? 'bg-emerald-900/60 text-white border-r-4 border-emerald-400 rounded-none'
                  : 'hover:bg-emerald-800/20 text-emerald-300 hover:text-white'
              }`}
            >
              <div className={`transition-colors duration-200 ${isActive ? 'text-white' : 'text-emerald-500 group-hover:text-emerald-300'}`}>
                {item.icon}
              </div>
              <span className="tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Logout button */}
      <div className="p-4 border-t border-[#082C25] shrink-0">
        <button
          type="button"
          id="btn-nav-logout"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 py-2 bg-[#092D26] hover:bg-[#124B40] text-emerald-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer border border-[#08241F]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout Portal</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Permanent sidepanel) */}
      <aside className="hidden lg:block w-64 h-screen shrink-0 sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div id="mobile-sidebar-backdrop" className="lg:hidden fixed inset-0 z-40 flex">
          {/* Backdrop */}
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 bg-[#041D18]/90 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-[#0B3C33] transition-transform duration-300 ease-in-out">
            <div className="absolute top-4 right-4 z-50">
              <button
                type="button"
                id="btn-sidebar-close"
                className="flex items-center justify-center w-8 h-8 rounded-full bg-emerald-900 text-emerald-300 hover:text-white"
                onClick={() => setIsMobileOpen(false)}
              >
                <X className="w-5 h-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
