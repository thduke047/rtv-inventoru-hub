/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Package,
  Wrench,
  Shuffle,
  MapPin,
  History,
  TrendingUp,
  FileText,
  Boxes,
  ArrowLeftRight,
  Gauge,
  CheckCheck,
  Bell,
  AlertTriangle,
  RotateCw,
  LogOut,
  Download,
  Tablet,
  Smartphone,
  Plug,
  Briefcase,
  Battery,
  List,
  Check,
  Play,
  Clock,
  HelpCircle,
  BarChart3
} from 'lucide-react';
import { InventoryItem, MovementLog } from './types';

interface DashboardViewProps {
  items: InventoryItem[];
  logs: MovementLog[];
  onNavigateToTab: (tab: string) => void;
  session: any;
  onLogout: () => void;
  addToast: (message: string, type?: 'success' | 'danger' | 'warning' | 'info') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  items,
  logs,
  onNavigateToTab,
  session,
  onLogout,
  addToast,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Calculations
  const totalItems = items.length;

  const statusCounts = {
    available: items.filter(i => i.status === 'available').length,
    'in-use': items.filter(i => i.status === 'in-use').length,
    'pending-approval': items.filter(i => i.status === 'pending-approval').length,
    maintenance: items.filter(i => i.status === 'maintenance').length,
    retired: items.filter(i => i.status === 'retired').length,
    'pending-transfer': items.filter(i => i.status === 'pending-transfer').length,
  };

  const totalTransfersInitiated = logs.filter(l => l.action === 'transfer_initiated').length;
  
  // Format Helper for timestamps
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

  // Force sync / simulation trigger
  const handleRefreshMetrics = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      addToast('Dashboard metrics re-synchronized with active ledger.', 'success');
    }, 600);
  };

  // CSV Category template download trigger
  const downloadCategoryTemplate = (categoryName: string) => {
    const defaultHeaders = 'id,name,type,status,assigned,district,notes\n';
    let row = '';
    const name = categoryName.toLowerCase();

    if (name.includes('tablet')) {
      row = 'TAB-1024,Samsung Galaxy Tab A8,tablet,available,,mbarara,Screen cracked';
    } else if (name.includes('phone')) {
      row = 'PHO-1277,iPhone 12,phone,in-use,Sarah Namale,Gulu,new battery';
    } else if (name.includes('charger')) {
      row = 'CHA-3321,Fast Charger Block,charger,maintenance,,mbarara,Pin bent';
    } else if (name.includes('bag')) {
      row = 'BAG-9901,Backpack,bag,retired,,Kagadi,Strap replacement';
    } else if (name.includes('power')) {
      row = 'PWB-4412,Anker PowerCore 20k,power-bank,available,,mbarara,Fully tested';
    } else {
      row = 'OTH-1234,Generic Accessory,other,available,,mbarara,Spare';
    }

    const csvContent = defaultHeaders + row;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `rtv_${name.replace(/\s+/g, '_')}_template.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`${categoryName} template download initiated successfully.`, 'success');
  };

  // Global inventory template download
  const handleDownloadGlobalTemplate = () => {
    const csvContent =
      'id,name,type,status,assigned,district,notes\n' +
      'TAB-1024,Samsung Galaxy Tab A8,tablet,available,,mbarara,Screen cracked\n' +
      'PHO-1277,iPhone 12,phone,in-use,Sarah Namale,Gulu,new battery\n' +
      'CHA-3321,Fast Charger Block,charger,maintenance,,mbarara,Pin bent\n' +
      'BAG-9901,Backpack,bag,retired,,Kagadi,Strap replacement\n' +
      'PWB-4412,Anker PowerCore 20k,power-bank,available,,mbarara,Fully tested';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'rtv_inventory_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Global inventory template download initiated.', 'success');
  };

  // Define Category display mappings
  const deviceCategories = [
    { name: 'Tablets', typeKey: 'tablet', icon: <Tablet className="w-5 h-5 text-blue-600" /> },
    { name: 'Phones', typeKey: 'phone', icon: <Smartphone className="w-5 h-5 text-blue-600" /> },
    { name: 'Chargers', typeKey: 'charger', icon: <Plug className="w-5 h-5 text-blue-600" /> },
    { name: 'Bags', typeKey: 'bag', icon: <Briefcase className="w-5 h-5 text-blue-600" /> },
    { name: 'Power Banks', typeKey: 'power-bank', icon: <Battery className="w-5 h-5 text-blue-600" /> },
  ];

  // Group items by unique districts for beautiful "Inventory by District" charts
  const districts = Array.from(new Set(items.map(i => i.district.trim().toLowerCase()).filter(d => d !== ''))) as string[];
  const districtsList = districts.length > 0 ? districts : ['mbarara', 'kampala', 'gulu', 'jinja'];

  const districtGroupData = districtsList.map(dist => {
    const filtered = items.filter(i => i.district.trim().toLowerCase() === dist);
    const available = filtered.filter(i => i.status === 'available').length;
    const inUse = filtered.filter(i => i.status === 'in-use').length;
    const maintenance = filtered.filter(i => i.status === 'maintenance').length;
    return {
      name: dist.charAt(0).toUpperCase() + dist.slice(1),
      total: filtered.length,
      available,
      inUse,
      maintenance,
    };
  });

  const actionBadges: Record<string, { bg: string; text: string }> = {
    creation: { bg: 'bg-green-150 text-green-700 border-green-200', text: 'Asset Added' },
    update: { bg: 'bg-sky-100/80 text-sky-800 border-sky-200', text: 'System Update' },
    deletion: { bg: 'bg-rose-100 text-rose-800 border-rose-200', text: 'Asset Deleted' },
    transfer_initiated: { bg: 'bg-purple-100 text-purple-800 border-purple-200', text: 'Dispatch Sent' },
    transfer_reversed: { bg: 'bg-orange-100 text-orange-850 border-orange-200', text: 'Dispatch Recalled' },
    assignment: { bg: 'bg-blue-100 text-blue-800 border-blue-200', text: 'Assigned' },
    assignment_reversed: { bg: 'bg-amber-100 text-amber-800 border border-amber-200', text: 'Assignment Revoked' },
  };

  return (
    <div id="dashboard-view" className="space-y-6 md:space-y-8 animate-fade-in pb-12">
      
      {/* 1. Header Card - Dynamic & exact layout match with User Avatar */}
      <div 
        id="dashboard-header-card" 
        className="bg-white p-5 md:p-6 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/50 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in"
      >
        <div className="flex items-start gap-3">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2 select-none">
              <span>{session.role === 'Super Admin' ? 'Admin Dashboard' : `${session.role} Dashboard`}</span>
              <button 
                onClick={handleRefreshMetrics} 
                disabled={isRefreshing}
                className="hover:bg-slate-100 p-1.5 rounded-full transition-all text-blue-600 cursor-pointer hover:scale-105 active:scale-95"
                title="Refresh real-time dashboard ledger statistics"
              >
                <RotateCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
              </button>
            </h2>
            <p className="text-slate-500 text-xs md:text-sm mt-0.5 md:mt-1 font-medium">
              Field equipment tracking & management overview
            </p>
          </div>
        </div>

        {/* User context & Action panel */}
        <div className="flex items-center justify-between md:justify-end gap-3.5 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
          <div className="flex items-center gap-3">
            {/* Bell Icon Notification status */}
            <div className="relative p-2.5 bg-slate-50 hover:bg-slate-100 rounded-full cursor-pointer transition text-slate-500 hover:text-slate-700 animate-fade-in">
              <Bell className="w-4.5 h-4.5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-ping" />
            </div>

            {/* Profile Avatar Cluster */}
            <div className="flex items-center gap-2 select-none cursor-pointer p-0.5">
              <div className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center font-bold text-base shadow-sm ring-2 ring-blue-50 transition">
                {session.username ? session.username.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="hidden sm:block text-left leading-none">
                <p className="text-xs font-extrabold text-slate-800 tracking-tight lowercase">
                  {session.username || 'admin'}
                </p>
                <p className="text-[10px] text-slate-400 font-bold capitalize mt-0.5">
                  {session.role || 'Admin'}
                </p>
              </div>
            </div>
          </div>

          {/* Explicit Logout Button with sign out icon */}
          <button 
            type="button"
            id="btn-dashboard-quick-logout"
            onClick={onLogout}
            className="border border-slate-205 hover:bg-slate-50 text-slate-600 hover:text-slate-800 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* 2. Top Metric KPI Row - Centered alignment, Clean typography, exactly like reference image */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        
        {/* Metric 1: Total Inventory Items */}
        <div
          id="metric-total-items-kpi"
          onClick={() => onNavigateToTab('inventory')}
          className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/10 flex flex-col items-center justify-center text-center min-h-[145px] hover:shadow-md hover:-translate-y-0.5 transition duration-150 cursor-pointer"
        >
          <span className="text-4xl md:text-[44px] font-extrabold text-slate-900 tracking-tight leading-none mb-2 select-none">
            {totalItems}
          </span>
          <span className="text-[13px] font-bold text-slate-500 tracking-tight select-none">
            Total Inventory Items
          </span>
        </div>

        {/* Metric 2: Items in Field Use */}
        <div
          id="metric-field-use-kpi"
          onClick={() => onNavigateToTab('inventory')}
          className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/10 flex flex-col items-center justify-center text-center min-h-[145px] hover:shadow-md hover:-translate-y-0.5 transition duration-150 cursor-pointer"
        >
          <span className="text-4xl md:text-[44px] font-extrabold text-slate-900 tracking-tight leading-none mb-2 select-none">
            {statusCounts['in-use']}
          </span>
          <span className="text-[13px] font-bold text-slate-500 tracking-tight select-none">
            Items in Field Use
          </span>
        </div>

        {/* Metric 3: Available for Assignment */}
        <div
          id="metric-available-kpi"
          onClick={() => onNavigateToTab('inventory')}
          className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/10 flex flex-col items-center justify-center text-center min-h-[145px] hover:shadow-md hover:-translate-y-0.5 transition duration-150 cursor-pointer"
        >
          <span className="text-4xl md:text-[44px] font-extrabold text-slate-900 tracking-tight leading-none mb-2 select-none">
            {statusCounts['available']}
          </span>
          <span className="text-[13px] font-bold text-slate-500 tracking-tight select-none">
            Available for Assignment
          </span>
        </div>

        {/* Metric 4: Pending Approval */}
        <div
          id="metric-pending-kpi"
          onClick={() => onNavigateToTab('inventory')}
          className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm shadow-slate-100/10 flex flex-col items-center justify-center text-center min-h-[145px] hover:shadow-md hover:-translate-y-0.5 transition duration-150 cursor-pointer"
        >
          <span className="text-4xl md:text-[44px] font-extrabold text-slate-900 tracking-tight leading-none mb-2 select-none">
            {statusCounts['pending-approval']}
          </span>
          <span className="text-[13px] font-bold text-slate-500 tracking-tight select-none">
            Pending Approval
          </span>
        </div>
      </div>

      {/* 3. Category Metrics breakdown row - 5 columns corresponding layout exactly like image */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 md:gap-4.5">
        {deviceCategories.map((cat) => {
          const catItems = items.filter(i => i.type.toLowerCase() === cat.typeKey);
          const count = catItems.length;
          const availableCount = catItems.filter(i => i.status === 'available').length;
          const inUseCount = catItems.filter(i => i.status === 'in-use').length;

          return (
            <div
              key={cat.typeKey}
              id={`cat-card-${cat.typeKey}`}
              className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm shadow-slate-150/20 hover:shadow-md transition-all duration-150 flex flex-col justify-between relative group overflow-hidden min-h-[180px]"
            >
              {/* Top Row: Icon & Download Template Trigger */}
              <div className="flex items-center justify-between w-full">
                <div className="p-2 bg-indigo-50/70 text-blue-600 rounded-xl">
                  {cat.icon}
                </div>
                
                {/* Micro actionable download template */}
                <button
                  type="button"
                  id={`btn-dl-template-${cat.typeKey}`}
                  onClick={() => downloadCategoryTemplate(cat.name)}
                  className="p-1 px-1.5 hover:bg-slate-50 text-slate-400 hover:text-blue-600 rounded-lg transition-colors cursor-pointer"
                  title={`Download CSV Import Template for ${cat.name}`}
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Title & Central Large Count */}
              <div className="mt-4 text-center">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{cat.name}</p>
                <h3 className="text-3xl font-extrabold text-slate-950 mt-1 select-none leading-none tracking-tight">
                  {count}
                </h3>
              </div>

              {/* Bottom Row status indicators split */}
              <div className="flex items-center justify-around gap-1 mt-3.5 pt-2.5 border-t border-slate-100 text-[11px] font-semibold">
                <span className="text-emerald-600 font-bold hover:scale-105 transition-all">
                  Available: {availableCount}
                </span>
                <span className="text-slate-350 select-none">|</span>
                <span className="text-blue-600 font-bold hover:scale-105 transition-all">
                  In Use: {inUseCount}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Alert Notification queues */}
      <div id="alerts-widget-panel" className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
        {/* Pending Tasks Panel */}
        <div className="bg-white p-4.5 rounded-xl border border-slate-100 shadow-xs flex items-start gap-3">
          <div className="p-2 bg-indigo-50 text-indigo-650 rounded-lg shrink-0">
            <Bell className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <span>Pending Tasks Alert Queue</span>
              <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.2 rounded-full font-bold">2 Active</span>
            </h4>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Supervisor dispatches are awaiting acknowledgment at Gulu and Moroto warehouses. Handover log verification is queued in the system.
            </p>
          </div>
        </div>

        {/* Low Stock Diagnostic warning */}
        <div className="bg-white p-4.5 rounded-xl border border-amber-200 bg-amber-50/15 shadow-xs flex items-start gap-3">
          <div className="p-2 bg-amber-100 text-amber-700 rounded-lg shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-amber-950 text-sm flex items-center gap-1.5">
              <span>Low Stock Diagnostics</span>
              <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.2 rounded-full font-bold">Warning</span>
            </h4>
            <p className="text-xs text-amber-900/80 mt-1 leading-relaxed">
              Available <strong className="font-semibold text-amber-950">charger</strong> bricks and <strong className="font-semibold text-amber-950">power banks</strong> are currently below the safety threshold in Mbarara main warehouse.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Inventory by District Panel Section */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden animate-fade-in">
        {/* Group Header exactly styled as photo */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            <h3 className="font-extrabold text-slate-900 text-base tracking-tight">Inventory by District</h3>
          </div>
          
          <div className="flex items-center gap-2">
            {/* View All Button */}
            <button
              onClick={() => onNavigateToTab('reports')}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-205 rounded-xl text-xs font-bold text-slate-650 bg-white hover:bg-slate-50 shadow-xs transition duration-150 cursor-pointer"
            >
              <List className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>View All</span>
            </button>

            {/* General template download */}
            <button 
              onClick={handleDownloadGlobalTemplate}
              className="p-1.5 border border-slate-205 rounded-xl hover:bg-slate-50 text-slate-550 hover:text-slate-850 shrink-0 transition cursor-pointer"
              title="Download standard import database spreadsheets"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>
        </div>

        {/* Dynamic District charts & lists representation */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {districtGroupData.map((data) => {
              const availableRate = data.total > 0 ? (data.available / data.total) * 105 : 0;
              const inUseRate = data.total > 0 ? (data.inUse / data.total) * 105 : 0;
              const maintenanceRate = data.total > 0 ? (data.maintenance / data.total) * 105 : 0;

              return (
                <div
                  key={data.name}
                  id={`district-bento-${data.name}`}
                  className="p-5 border border-slate-105 rounded-2xl bg-slate-50/35 hover:bg-slate-50/60 hover:shadow-xs transition duration-150 flex flex-col justify-between"
                >
                  <div>
                    {/* Region name & total quantity */}
                    <div className="flex items-start justify-between gap-1.5 mb-3.5">
                      <span className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5 capitalize">
                        <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span>{data.name} Warehouse</span>
                      </span>
                      <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                        {data.total} {data.total === 1 ? 'asset' : 'assets'}
                      </span>
                    </div>

                    {/* Proportional graphical progress segment bar */}
                    {data.total > 0 ? (
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex mb-4 shadow-inner">
                        <div 
                          className="bg-emerald-500 h-full transition-all" 
                          style={{ width: `${Math.max(10, (data.available / data.total) * 100)}%` }}
                          title={`Available: ${data.available}`}
                        />
                        <div 
                          className="bg-blue-500 h-full transition-all" 
                          style={{ width: `${Math.max(10, (data.inUse / data.total) * 100)}%` }}
                          title={`In Use: ${data.inUse}`}
                        />
                        <div 
                          className="bg-orange-500 h-full transition-all" 
                          style={{ width: `${Math.max(10, (data.maintenance / data.total) * 100)}%` }}
                          title={`In Maintenance: ${data.maintenance}`}
                        />
                      </div>
                    ) : (
                      <div className="h-2 w-full rounded-full bg-slate-105 mb-4" />
                    )}
                  </div>

                  {/* regional status logs counts breakdown */}
                  <div className="grid grid-cols-3 gap-1.5 text-[11px] text-slate-500 font-semibold pt-1">
                    <div className="flex flex-col">
                      <span className="text-emerald-600 font-bold">● Available</span>
                      <span className="text-slate-800 font-bold mt-0.5 ml-2.5">{data.available}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-blue-600 font-bold">● Field Use</span>
                      <span className="text-slate-800 font-bold mt-0.5 ml-2.5">{data.inUse}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-orange-600 font-bold">● Repair</span>
                      <span className="text-slate-800 font-bold mt-0.5 ml-2.5">{data.maintenance}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Recent Activity Ledger log list table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden animate-fade-in mb-8">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-blue-600 animate-pulse" />
            <h3 className="font-extrabold text-slate-900 text-base">Recent Activities</h3>
          </div>
          <button
            type="button"
            id="link-all-activities-btn"
            onClick={() => onNavigateToTab('audit')}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer transition"
          >
            Manage Audit Logs &rarr;
          </button>
        </div>

        <div className="overflow-x-auto min-w-full">
          <table id="dashboard-activity-table" className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-100">
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">Time</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">User</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">Action</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">Item ID</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {logs.slice(0, 5).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-450">
                    No movement logs registered. Initiate actions to record history.
                  </td>
                </tr>
              ) : (
                logs.slice(0, 5).map((log) => {
                  const badge = actionBadges[log.action] || { bg: 'bg-slate-100/80 text-slate-700 border-slate-205', text: log.action };
                  return (
                    <tr key={log.id} id={`recent-row-${log.id}`} className="hover:bg-slate-50/40 transition-colors">
                      <td className="px-6 py-3.5 text-xs font-mono text-slate-500 whitespace-nowrap">{formatTime(log.timestamp)}</td>
                      <td className="px-6 py-3.5 font-bold text-slate-705 whitespace-nowrap">{log.actor}</td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.bg} ${badge.text}`}>
                          {badge.text}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs font-semibold text-blue-600 whitespace-nowrap">{log.item_id}</td>
                      <td className="px-6 py-3.5 text-slate-600 max-w-md truncate" title={log.details}>
                        {log.details}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
