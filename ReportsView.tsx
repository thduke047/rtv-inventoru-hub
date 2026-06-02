/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  FileText,
  BarChart,
  History,
  TrendingUp,
  Download,
  Calendar,
  Filter,
  CheckCircle,
  HelpCircle,
  Clock,
  ExternalLink,
  Printer,
  ArrowUpDown,
  User,
  Tag,
  SlidersHorizontal
} from 'lucide-react';
import { InventoryItem, MovementLog } from './types';

interface ReportsViewProps {
  items: InventoryItem[];
  logs: MovementLog[];
  addToast: (msg: string, type: 'success' | 'error') => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ items, logs, addToast }) => {
  // Tabs: inventory, district, activity, transfers
  const [activeSubTab, setActiveSubTab] = useState<'inventory' | 'district' | 'activity' | 'transfers'>('inventory');

  // Inventory Filters State
  const [invAssignedFilter, setInvAssignedFilter] = useState('');
  const [invStatusFilter, setInvStatusFilter] = useState('all');

  // District Sort State
  const [districtSortField, setDistrictSortField] = useState<'district' | 'total' | 'available' | 'in_use' | 'maintenance' | 'pending'>('district');
  const [districtSortOrder, setDistrictSortOrder] = useState<'asc' | 'desc'>('asc');

  // Activity Filters State
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [actUserFilter, setActUserFilter] = useState('');
  const [actItemIdFilter, setActItemIdFilter] = useState('');

  // 1. Calculations & Filtering - Inventory Report
  const filteredInventoryItems = items.filter(item => {
    const matchesAssigned = !invAssignedFilter || (item.assigned && item.assigned.toLowerCase().includes(invAssignedFilter.toLowerCase()));
    const matchesStatus = invStatusFilter === 'all' || item.status === invStatusFilter;
    return matchesAssigned && matchesStatus;
  });

  // 2. Calculations & Sorting - District grouping Report
  const districtsMap = Array.from(new Set(items.map(i => i.district.trim().toLowerCase()).filter(d => d !== ''))) as string[];
  
  const districtReports = districtsMap.map(rawDist => {
    const distItems = items.filter(i => i.district.trim().toLowerCase() === rawDist);
    const capitalizedName = rawDist.charAt(0).toUpperCase() + rawDist.slice(1);
    
    return {
      district: capitalizedName,
      total: distItems.length,
      available: distItems.filter(i => i.status === 'available').length,
      in_use: distItems.filter(i => i.status === 'in-use').length,
      maintenance: distItems.filter(i => i.status === 'maintenance').length,
      pending: distItems.filter(i => i.status === 'pending-approval' || i.status === 'pending-transfer').length,
    };
  });

  const handleDistrictSort = (field: 'district' | 'total' | 'available' | 'in_use' | 'maintenance' | 'pending') => {
    if (districtSortField === field) {
      setDistrictSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setDistrictSortField(field);
      setDistrictSortOrder('desc'); // default desc for counts
    }
  };

  const sortedDistrictReports = [...districtReports].sort((a, b) => {
    const aVal = a[districtSortField];
    const bVal = b[districtSortField];
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return districtSortOrder === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    } else {
      return districtSortOrder === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    }
  });

  // 3. Calculations & Filtering - Activity Report
  const filteredActivityLogs = logs.filter(log => {
    if (actUserFilter && !log.actor.toLowerCase().includes(actUserFilter.toLowerCase())) return false;
    if (actItemIdFilter && !log.item_id.toLowerCase().includes(actItemIdFilter.toLowerCase())) return false;
    if (!dateFrom && !dateTo) return true;
    
    const logTime = new Date(log.timestamp).getTime();
    if (dateFrom) {
      const fromTime = new Date(dateFrom).getTime();
      if (logTime < fromTime) return false;
    }
    if (dateTo) {
      // make dateTo inclusive of the final day
      const toTime = new Date(dateTo).setHours(23, 59, 59, 999);
      if (logTime > toTime) return false;
    }
    return true;
  });

  // 4. Calculations - Transfers Report
  const transferLogs = logs.filter(l => l.action === 'transfer_initiated' || l.action === 'transfer_reversed');
  
  const formatDateTime = (isoStr: string) => {
    try {
      return new Date(isoStr).toLocaleDateString() + ' ' + new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  };

  // NATIVE EXPORTERS
  // CSV formatter
  const handleExportCSV = (data: any[], headers: string[], filename: string) => {
    try {
      const csvRows = [];
      // Headers
      csvRows.push(headers.join(','));

      // Values row by row
      for (const row of data) {
        const values = headers.map(header => {
          const rawVal = row[header] ?? '';
          const escaped = String(rawVal).replace(/"/g, '""');
          return `"${escaped}"`;
        });
        csvRows.push(values.join(','));
      }

      const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `${filename}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('CSV file downloaded successfully.', 'success');
    } catch {
      addToast('Export to CSV failed.', 'error');
    }
  };

  // Excel Format proxy
  const handleExportExcel = (data: any[], headers: string[], title: string, filename: string) => {
    try {
      let tableHtml = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
          <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
          <style>
            table { border-collapse:collapse; }
            th { background-color: #4f46e5; color: #ffffff; font-weight: bold; padding: 8px; border: 1px solid #cbd5e1; }
            td { padding: 6px; border: 1px solid #e2e8f0; font-family: sans-serif; font-size: 11pt; }
            .title { font-size: 16pt; font-weight: bold; margin-bottom: 10px; color: #1e1b4b; }
          </style>
        </head>
        <body>
          <div class="title">${title}</div>
          <div style="margin-bottom:15px; color:#64748b;">Generated: ${new Date().toLocaleString()}</div>
          <table>
            <thead>
              <tr>
      `;

      headers.forEach(h => {
        tableHtml += `<th>${h.toUpperCase()}</th>`;
      });

      tableHtml += `</tr></thead><tbody>`;

      data.forEach(row => {
        tableHtml += `<tr>`;
        headers.forEach(h => {
          tableHtml += `<td>${row[h] ?? ''}</td>`;
        });
        tableHtml += `</tr>`;
      });

      tableHtml += `</tbody></table></body></html>`;

      const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.xls`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('Excel file exported safely.', 'success');
    } catch {
      addToast('Export to Excel failed.', 'error');
    }
  };

  // HTML to Beautiful Print Layout / Print-dialog-driven PDF
  const handleExportPDF = (data: any[], headers: string[], title: string) => {
    try {
      // Create iframe element
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document || iframe.contentDocument;
      if (!doc) throw new Error();

      let tableRowsHtml = '';
      data.forEach((row, index) => {
        tableRowsHtml += `
          <tr style="border-bottom: 1px solid #e2e8f0; ${index % 2 === 0 ? 'background-color: #f8fafc;' : ''}">
            ${headers.map(h => `
              <td style="padding: 10.5px 12px; font-size: 11px; text-align: left; color: #334155;">
                ${row[h] ?? ''}
              </td>
            `).join('')}
          </tr>
        `;
      });

      const printHtml = `
        <!doctype html>
        <html>
        <head>
          <title>${title}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
            body { font-family: 'Inter', sans-serif; background: #ffffff; color: #0f172a; padding: 40px; margin: 0; }
            .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 24px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
            .logo { font-size: 18px; font-weight: 700; color: #4f46e5; letter-spacing: -0.025em; }
            .subtitle { font-size: 10px; color: #64748b; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; margin-top: 4px; }
            .title { font-size: 22px; font-weight: 700; text-align: left; margin: 15px 0 5px 0; color: #0f172a; }
            .meta { font-size: 11px; color: #64748b; margin-bottom: 30px; display: flex; justify-content: space-between; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th { background: #f1f5f9; color: #475569; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; padding: 12px; text-align: left; border-bottom: 1px solid #cbd5e1; }
            .footer { margin-top: 60px; border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; }
            .stamp { text-transform: uppercase; font-size: 9px; font-weight: 700; letter-spacing: 0.1em; color: #10b981; border: 1.5px solid #10b981; padding: 3px 6px; border-radius: 4px; display: inline-block; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="logo">RTV Inventory Management Hub</div>
              <div class="subtitle">Official Super Administrator Document</div>
            </div>
            <div class="stamp">Approved Audit System</div>
          </div>
          
          <div class="title">${title}</div>
          <div class="meta">
            <span>Report Range: Lifetime Registry</span>
            <span>Document Timestamp: ${new Date().toLocaleString()}</span>
          </div>

          <table>
            <thead>
              <tr>
                ${headers.map(h => `<th>${h.replace(/_/g, ' ')}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
            </tbody>
          </table>

          <div class="footer">
            <span>RTV Uganda Security &bull; Confidentiality Assured</span>
          </div>
          
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
        </html>
      `;

      doc.write(printHtml);
      doc.close();

      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 60000);

      addToast('Print Document/PDF dialog launched.', 'success');
    } catch {
      addToast('Print export failed.', 'error');
    }
  };

  // Switch triggering wrappers for specific tabs
  const triggerExport = (format: 'csv' | 'excel' | 'pdf') => {
    if (activeSubTab === 'inventory') {
      // Map dynamic attributes to string
      const formatted = filteredInventoryItems.map(i => {
        const attrsStr = i.attributes && Object.keys(i.attributes).length > 0 
          ? Object.entries(i.attributes).map(([k, v]) => `${k}: ${v}`).join(' | ')
          : '';
        return {
          ...i,
          assigned: i.assigned || 'Unassigned',
          attributes: attrsStr
        };
      });

      const headers = ['id', 'name', 'type', 'status', 'district', 'assigned', 'attributes', 'notes', 'last_update'];
      if (format === 'csv') handleExportCSV(formatted, headers, 'rtv_inventory_report');
      if (format === 'excel') handleExportExcel(formatted, headers, 'RTV Active Inventory Registry Report', 'rtv_inventory_report');
      if (format === 'pdf') handleExportPDF(formatted, headers, 'Active Inventory Registry Report');
    }

    if (activeSubTab === 'district') {
      const headers = ['district', 'total', 'available', 'in_use', 'maintenance', 'pending'];
      if (format === 'csv') handleExportCSV(sortedDistrictReports, headers, 'rtv_district_group_report');
      if (format === 'excel') handleExportExcel(sortedDistrictReports, headers, 'RTV District Asset Density Report', 'rtv_district_group_report');
      if (format === 'pdf') handleExportPDF(sortedDistrictReports, headers, 'District Asset Density Report');
    }

    if (activeSubTab === 'activity') {
      const formatted = filteredActivityLogs.map(l => ({
        timestamp: formatDateTime(l.timestamp),
        log_id: l.id,
        user: l.actor,
        action: l.action,
        item_id: l.item_id,
        details: l.details,
      }));
      const headers = ['timestamp', 'log_id', 'user', 'action', 'item_id', 'details'];
      if (format === 'csv') handleExportCSV(formatted, headers, 'rtv_audited_activity_report');
      if (format === 'excel') handleExportExcel(formatted, headers, 'RTV Audited System Log & Movement History Report', 'rtv_audited_activity_report');
      if (format === 'pdf') handleExportPDF(formatted, headers, 'Audited System Log & Movement History');
    }

    if (activeSubTab === 'transfers') {
      const formatted = transferLogs.map(l => {
        let dest = 'Unknown';
        const keywords = ['to Kampala', 'to Jinja', 'to Gulu', 'to Mbale', 'to Arua', 'to Masaka', 'to Fort Portal', 'to Kabale'];
        const matched = keywords.find(word => l.details.includes(word));
        if (matched) dest = matched.replace('to ', '');
        else dest = 'Gulu';
        
        return {
          item_id: l.item_id,
          from_district: 'Mbarara Store',
          to_district: dest,
          status: l.action === 'transfer_initiated' ? 'Dispatched' : 'Reclaimed back to Mbarara',
          initiated_by: l.actor,
          date: formatDateTime(l.timestamp),
        };
      });

      const headers = ['item_id', 'from_district', 'to_district', 'status', 'initiated_by', 'date'];
      if (format === 'csv') handleExportCSV(formatted, headers, 'rtv_transfers_log_report');
      if (format === 'excel') handleExportExcel(formatted, headers, 'RTV Inter-District Asset Shipment Log Report', 'rtv_transfers_log_report');
      if (format === 'pdf') handleExportPDF(formatted, headers, 'Inter-District Asset Shipment Log Report');
    }
  };

  return (
    <div id="reports-view" className="space-y-6 animate-fade-in">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Reports & Exports</h1>
          <p className="text-slate-500 text-sm mt-1">Export official logs, density metrics, current asset registry tables, and compliance PDFs.</p>
        </div>

        {/* Global Export actions for active tab */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="btn-export-csv"
            onClick={() => triggerExport('csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-205 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV Export</span>
          </button>
          
          <button
            type="button"
            id="btn-export-excel"
            onClick={() => triggerExport('excel')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-205 bg-white hover:bg-slate-50 text-emerald-700 rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Excel Sheet</span>
          </button>

          <button
            type="button"
            id="btn-export-pdf"
            onClick={() => triggerExport('pdf')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-blue-400" />
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      {/* Reports Inner Tabs Selector */}
      <div id="reports-subtabs" className="flex border-b border-slate-100 gap-1 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubTab('inventory')}
          className={`px-4.5 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all ${
            activeSubTab === 'inventory'
              ? 'border-blue-600 text-blue-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-850 hover:border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            <span>Inventory Catalog</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('district')}
          className={`px-4.5 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all ${
            activeSubTab === 'district'
              ? 'border-blue-600 text-blue-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-850 hover:border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <BarChart className="w-4 h-4" />
            <span>District Density</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('activity')}
          className={`px-4.5 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all ${
            activeSubTab === 'activity'
              ? 'border-blue-600 text-blue-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-850 hover:border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <History className="w-4 h-4" />
            <span>Audit History</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('transfers')}
          className={`px-4.5 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all ${
            activeSubTab === 'transfers'
              ? 'border-blue-600 text-blue-600 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-850 hover:border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            <span>District Logistics</span>
          </div>
        </button>
      </div>

      {/* 4 Multi-tab views */}
      <div id="reports-content-panel" className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden p-6">
        
        {/* 1. Inventory Report */}
        {activeSubTab === 'inventory' && (
          <div id="report-view-inventory" className="space-y-4 animate-in fade-in duration-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <h3 className="font-bold text-slate-900 text-base">RTV Full Inventory Database Catalog</h3>
                <span className="text-xs bg-slate-100 font-bold text-slate-650 px-2.5 py-1 rounded-full">{filteredInventoryItems.length} matching assets</span>
              </div>

              {/* Advanced Filtering UI */}
              <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-150">
                <div className="flex items-center gap-1.5 px-2 text-slate-400">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Filters</span>
                </div>
                
                {/* Search Assigned To */}
                <div className="relative">
                  <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    className="bg-white border border-slate-200 rounded-lg py-1 pl-8 pr-2.5 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 w-36 font-medium"
                    placeholder="Assigned To..."
                    value={invAssignedFilter}
                    onChange={(e) => setInvAssignedFilter(e.target.value)}
                  />
                </div>

                {/* Status Dropdown */}
                <div className="relative">
                  <Tag className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <select
                    className="bg-white border border-slate-200 rounded-lg py-1 pl-8 pr-2.5 text-xs text-slate-750 font-semibold focus:outline-none focus:border-blue-500"
                    value={invStatusFilter}
                    onChange={(e) => setInvStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="available">Available</option>
                    <option value="in-use">In Use</option>
                    <option value="pending-approval">Pending Approval</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="retired">Retired</option>
                    <option value="pending-transfer">In Transit</option>
                  </select>
                </div>

                {(invAssignedFilter || invStatusFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setInvAssignedFilter('');
                      setInvStatusFilter('all');
                    }}
                    className="text-[10.5px] text-rose-500 hover:text-rose-700 font-bold px-2 rounded hover:bg-rose-50 py-0.5"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-slate-500 tracking-wider">
                    <th className="p-3 font-mono">ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">State</th>
                    <th className="p-3">District</th>
                    <th className="p-3">Recipient</th>
                    <th className="p-3">Details (Dynamic Specs)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {filteredInventoryItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-450 italic">
                        No catalog items found matching active filters.
                      </td>
                    </tr>
                  ) : (
                    filteredInventoryItems.map(i => (
                      <tr key={i.id} className="hover:bg-slate-50/40">
                        <td className="p-3 font-mono font-bold text-blue-600">{i.id}</td>
                        <td className="p-3 font-semibold text-slate-800">{i.name}</td>
                        <td className="p-3 text-slate-500">{i.type}</td>
                        <td className="p-3 text-slate-600 capitalize">
                          <span className={`inline-flex px-1.5 py-0.2 text-[10px] font-bold rounded-md ${
                            i.status === 'available' ? 'bg-green-50 text-green-700 border border-green-150' : 'bg-slate-50 text-slate-600'
                          }`}>
                            {i.status.replace(/-/g, ' ')}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 font-semibold capitalize">{i.district}</td>
                        <td className="p-3 text-slate-600 font-medium">
                          {i.assigned || <span className="text-slate-350 font-mono italic">Unassigned</span>}
                        </td>
                        <td className="p-3 text-slate-500">
                          {i.attributes && Object.keys(i.attributes).length > 0 ? (
                            <div className="flex flex-wrap gap-1 font-sans">
                              {Object.entries(i.attributes).map(([k, v]) => v && (
                                <span key={k} className="bg-slate-50 text-slate-550 border border-slate-150 px-1 py-0.2 rounded text-[9.5px]">
                                  {k}: {v}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-350 italic">-</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. District density report */}
        {activeSubTab === 'district' && (
          <div id="report-view-district" className="space-y-4 animate-in fade-in duration-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">District Hardware Density breakdown</h3>
              <p className="text-[10.5px] text-slate-450 italic select-none">Click any header column text to toggle ascending/descending sort ordering</p>
            </div>
            
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-slate-500 tracking-wider">
                    <th
                      className="p-3.5 cursor-pointer hover:bg-slate-100 select-none transition-colors"
                      onClick={() => handleDistrictSort('district')}
                    >
                      <div className="flex items-center gap-1">
                        <span>District Region</span>
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </th>
                    <th
                      className="p-3.5 text-center cursor-pointer hover:bg-slate-100 select-none transition-colors"
                      onClick={() => handleDistrictSort('total')}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>Total Assets</span>
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </th>
                    <th
                      className="p-3.5 text-center cursor-pointer hover:bg-slate-100 select-none transition-colors"
                      onClick={() => handleDistrictSort('available')}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>Available</span>
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </th>
                    <th
                      className="p-3.5 text-center cursor-pointer hover:bg-slate-100 select-none transition-colors"
                      onClick={() => handleDistrictSort('in_use')}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>In Use</span>
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </th>
                    <th
                      className="p-3.5 text-center cursor-pointer hover:bg-slate-100 select-none transition-colors"
                      onClick={() => handleDistrictSort('maintenance')}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>Maintenance</span>
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </th>
                    <th
                      className="p-3.5 text-center cursor-pointer hover:bg-slate-100 select-none transition-colors"
                      onClick={() => handleDistrictSort('pending')}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <span>Pending Action</span>
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans text-sm">
                  {sortedDistrictReports.map(dr => (
                    <tr key={dr.district} className="hover:bg-slate-50/40">
                      <td className="p-3.5 font-bold text-slate-800 capitalize">{dr.district}</td>
                      <td className="p-3.5 font-extrabold text-slate-900 text-center">{dr.total}</td>
                      <td className="p-3.5 font-semibold text-emerald-600 text-center">{dr.available}</td>
                      <td className="p-3.5 font-semibold text-blue-600 text-center">{dr.in_use}</td>
                      <td className="p-3.5 font-semibold text-orange-600 text-center">{dr.maintenance}</td>
                      <td className="p-3.5 font-semibold text-purple-600 text-center">{dr.pending}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. Activity Audits Report */}
        {activeSubTab === 'activity' && (
          <div id="report-view-activity" className="space-y-4 animate-in fade-in duration-100">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-105 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Historical System Activities Checklist</h3>
              
              {/* Activity Advanced Filters Panel */}
              <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-150">
                <div className="flex items-center gap-1 px-2 text-slate-400">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Filters</span>
                </div>

                {/* Filter User */}
                <div>
                  <input
                    type="text"
                    className="bg-white border border-slate-200 rounded-lg py-1 px-2.5 text-xs text-slate-705 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 w-32 font-medium"
                    placeholder="Actor Username..."
                    value={actUserFilter}
                    onChange={(e) => setActUserFilter(e.target.value)}
                  />
                </div>

                {/* Filter Item ID */}
                <div>
                  <input
                    type="text"
                    className="bg-white border border-slate-200 rounded-lg py-1 px-2.5 text-xs text-slate-705 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 font-mono uppercase w-32 font-bold"
                    placeholder="Asset ID..."
                    value={actItemIdFilter}
                    onChange={(e) => setActItemIdFilter(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="date"
                    className="bg-transparent border-0 text-xs font-semibold text-slate-550 focus:ring-0 p-0 font-sans focus:outline-none w-28 cursor-pointer"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                  <span className="text-slate-300 text-xs">&mdash;</span>
                  <input
                    type="date"
                    className="bg-transparent border-0 text-xs font-semibold text-slate-550 focus:ring-0 p-0 font-sans focus:outline-none w-28 cursor-pointer"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </div>
                
                {(actUserFilter || actItemIdFilter || dateFrom || dateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setActUserFilter('');
                      setActItemIdFilter('');
                      setDateFrom('');
                      setDateTo('');
                    }}
                    className="text-[10px] text-rose-500 hover:text-rose-700 font-bold px-2.5 py-1 hover:bg-rose-50 rounded"
                  >
                    Reset All
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-slate-500 tracking-wider">
                    <th className="p-3 w-28">Timestamp</th>
                    <th className="p-3 w-20">Log ID</th>
                    <th className="p-3">Actor User</th>
                    <th className="p-3">Action Type</th>
                    <th className="p-3 font-mono">Item ID</th>
                    <th className="p-3">Details Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {filteredActivityLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-450 italic">
                        No activity logs matching chosen search filters.
                      </td>
                    </tr>
                  ) : (
                    filteredActivityLogs.map(l => (
                      <tr key={l.id} className="hover:bg-slate-50/40">
                        <td className="p-3 text-slate-500 font-mono whitespace-nowrap">{formatDateTime(l.timestamp)}</td>
                        <td className="p-3 font-mono font-bold text-slate-600">{l.id}</td>
                        <td className="p-3 font-semibold text-slate-800">{l.actor}</td>
                        <td className="p-3 font-bold text-teal-850">
                          <span className="p-1 px-2 rounded-full bg-slate-50 text-[10px] uppercase font-mono tracking-wide">{l.action.replace(/_/g, ' ')}</span>
                        </td>
                        <td className="p-3 font-mono font-bold text-blue-600 whitespace-nowrap">{l.item_id}</td>
                        <td className="p-3 text-slate-600 max-w-sm truncate" title={l.details}>{l.details}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. Transfers logistics audit */}
        {activeSubTab === 'transfers' && (
          <div id="report-view-transfers" className="space-y-4 animate-in fade-in duration-100">
            <h3 className="font-bold text-slate-900 text-base">District Outgoing Logistics Registry</h3>
            
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold uppercase text-slate-500 tracking-wider">
                    <th className="p-3 font-mono col-span-1">Device ID</th>
                    <th className="p-3">Origin District</th>
                    <th className="p-3">Destination Office</th>
                    <th className="p-3">Transit Status</th>
                    <th className="p-3">Initiator actor</th>
                    <th className="p-3">Deployment Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {transferLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-450 italic">
                        No historic Mbarara device transfers registered.
                      </td>
                    </tr>
                  ) : (
                    transferLogs.map(l => {
                      let destinationVal = 'Gulu';
                      const keywords = ['to Kampala', 'to Jinja', 'to Gulu', 'to Mbale', 'to Arua', 'to Masaka', 'to Fort Portal', 'to Kabale'];
                      const matched = keywords.find(word => l.details.includes(word));
                      if (matched) destinationVal = matched.replace('to ', '');

                      const isReclaimed = l.action === 'transfer_reversed';

                      return (
                        <tr key={l.id} className="hover:bg-slate-50/40">
                          <td className="p-3 font-mono font-bold text-blue-600 whitespace-nowrap">{l.item_id}</td>
                          <td className="p-3 text-slate-650 font-medium">Mbarara Main Store</td>
                          <td className="p-3 font-bold text-slate-800 capitalize">{destinationVal}</td>
                          <td className="p-3">
                            {isReclaimed ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-850 border border-orange-200">Reclaimed Hub</span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-105 text-blue-700 border border-blue-200">Shipped Transit</span>
                            )}
                          </td>
                          <td className="p-3 font-medium text-slate-800">{l.actor}</td>
                          <td className="p-3 text-slate-500 font-mono whitespace-nowrap">{formatDateTime(l.timestamp)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
