/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  RefreshCw,
  Upload,
  Download,
  Trash2,
  Edit,
  X,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
  Check,
  UserPlus,
  MapPin,
  AlertTriangle,
  Wrench
} from 'lucide-react';
import { InventoryItem, ItemType, ItemStatus, Category } from './types';
import { ConfirmModal } from './ConfirmModal';
import { getCategories, getDistricts } from '../db';

interface InventoryViewProps {
  items: InventoryItem[];
  onUpdateItems: (newItems: InventoryItem[]) => void;
  onAddLog: (item_id: string, action: any, details: string) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  items,
  onUpdateItems,
  onAddLog,
  addToast,
}) => {
  // Search & Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modal State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);

  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [formAttributes, setFormAttributes] = useState<Record<string, string>>({});

  useEffect(() => {
    setCategoriesList(getCategories());
    setDistricts(getDistricts());
  }, [isFormModalOpen]);

  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  // Delete State
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);

  // Form Field State
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<ItemType>('Tablet');
  const [formStatus, setFormStatus] = useState<ItemStatus>('available');
  const [formDistrict, setFormDistrict] = useState('mbarara');
  const [formAssigned, setFormAssigned] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Bulk Upload state
  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);

  const formModalRef = useRef<HTMLDivElement>(null);
  const bulkModalRef = useRef<HTMLDivElement>(null);

  // Auto pre-fill or generate ID based on Type
  useEffect(() => {
    if (!editingItem && formId === '') {
      // Just showing hints, we don't force a value until save to allow user choice as requested:
      // "Item ID (optional, auto-generate if empty... e.g., TAB-1234 based on type prefix)"
    }
  }, [formType, editingItem]);

  // Handle ESC closing for both modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFormModalOpen) closeFormModal();
        if (isBulkModalOpen) closeBulkModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFormModalOpen, isBulkModalOpen]);

  // Open Form for Add
  const openAddModal = () => {
    setEditingItem(null);
    setFormId('');
    setFormName('');
    const defaultCatName = categoriesList[0]?.name || 'Tablet';
    setFormType(defaultCatName);
    setFormStatus('available');
    const firstDistrict = getDistricts()[0] || 'Mbarara';
    setFormDistrict(firstDistrict);
    setFormAssigned('');
    setFormNotes('');
    
    // Initialize blank attributes specs
    const matchedCat = categoriesList[0];
    const initialAttrs: Record<string, string> = {};
    if (matchedCat) {
      matchedCat.attributes.forEach(attr => {
        initialAttrs[attr] = '';
      });
    }
    setFormAttributes(initialAttrs);

    setIsFormModalOpen(true);
  };

  // Open Form for Edit
  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    setFormId(item.id);
    setFormName(item.name);
    setFormType(item.type);
    setFormStatus(item.status);
    setFormDistrict(item.district);
    setFormAssigned(item.assigned || '');
    setFormNotes(item.notes);

    // Initialize editing attributes
    const matchedCat = categoriesList.find(c => c.name === item.type);
    const initialAttrs: Record<string, string> = {};
    if (matchedCat) {
      matchedCat.attributes.forEach(attr => {
        initialAttrs[attr] = item.attributes?.[attr] || '';
      });
    }
    setFormAttributes(initialAttrs);

    setIsFormModalOpen(true);
  };

  const closeFormModal = () => {
    setIsFormModalOpen(false);
    setEditingItem(null);
  };

  // Form Save
  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formName.trim()) {
      addToast('Name is a required field.', 'error');
      return;
    }

    const matchedType = formType;
    let finalId = formId.trim();

    if (!editingItem) {
      // Adding new item
      if (!finalId) {
        // Autogenerate: TAB-1234
        const prefixMap: Record<ItemType, string> = {
          Tablet: 'TAB',
          Laptop: 'LAP',
          Desktop: 'DES',
          Phone: 'PHO',
          Other: 'OTH',
        };
        const prefix = prefixMap[matchedType] || 'AST';
        const rand = Math.floor(1000 + Math.random() * 9000);
        finalId = `${prefix}-${rand}`;
        
        // Loop to avoid duplicate ID in the highly unlikely collision case
        while (items.some(i => i.id === finalId)) {
          finalId = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
        }
      } else {
        // Check manually typed ID duplicate
        if (items.some(i => i.id.toLowerCase() === finalId.toLowerCase())) {
          addToast(`An item with ID ${finalId} already exists.`, 'error');
          return;
        }
      }

      const newItem: InventoryItem = {
        id: finalId,
        name: formName.trim(),
        type: formType,
        status: formStatus,
        assigned: formAssigned.trim() === '' ? null : formAssigned.trim(),
        district: formDistrict.trim() || 'mbarara',
        notes: formNotes.trim(),
        last_update: new Date().toISOString(),
        attributes: formAttributes,
      };

      const newItems = [newItem, ...items];
      onUpdateItems(newItems);
      onAddLog(
        finalId,
        'creation',
        `Asset added. Name: ${newItem.name}, Type: ${newItem.type}, Status: ${newItem.status}, District: ${newItem.district}`
      );
      addToast(`Asset ${finalId} created successfully.`, 'success');

    } else {
      // Editing existing item
      const updatedItems = items.map(item => {
        if (item.id === editingItem.id) {
          return {
            ...item,
            name: formName.trim(),
            type: formType,
            status: formStatus,
            assigned: formAssigned.trim() === '' ? null : formAssigned.trim(),
            district: formDistrict.trim() || 'mbarara',
            notes: formNotes.trim(),
            last_update: new Date().toISOString(),
            attributes: formAttributes,
          };
        }
        return item;
      });

      onUpdateItems(updatedItems);
      onAddLog(
        editingItem.id,
        'update',
        `Asset modified. Changed status: ${formStatus}, District: ${formDistrict}, Assigned: ${formAssigned || 'None'}`
      );
      addToast(`Asset ${editingItem.id} updated successfully.`, 'success');
    }

    closeFormModal();
  };

  // Delete item handler
  const handleDeleteItem = () => {
    if (!itemToDelete) return;
    const itemCatalogId = itemToDelete.id;
    const itemName = itemToDelete.name;

    const filtered = items.filter(i => i.id !== itemCatalogId);
    onUpdateItems(filtered);
    
    onAddLog(
      itemCatalogId,
      'deletion',
      `Asset permanently removed. Name: ${itemName}, District: ${itemToDelete.district}`
    );

    addToast(`Asset ${itemCatalogId} has been deleted permanently.`, 'success');
    setItemToDelete(null);
  };

  // Status Reversal - toggle Status available <-> assigned/in-use/maintenance
  const handleReverseStatus = (item: InventoryItem) => {
    let newStatus: ItemStatus = 'available';
    let detailsMsg = '';

    if (item.status === 'in-use') {
      newStatus = 'available';
      detailsMsg = 'Status toggled from in-use to available';
    } else if (item.status === 'maintenance') {
      newStatus = 'available';
      detailsMsg = 'Status toggled from maintenance to available';
    } else if (item.status === 'available') {
      newStatus = 'in-use';
      detailsMsg = 'Status toggled from available to in-use';
    } else {
      // For pending or other statuses, default toggle back to available
      newStatus = 'available';
      detailsMsg = `Status reset from ${item.status} to available`;
    }

    // Capture previous status
    const prevStatus = item.status;

    const updated = items.map(i => {
      if (i.id === item.id) {
        return {
          ...i,
          status: newStatus,
          // Clear assignment if toggled to available, or update timestamp
          assigned: newStatus === 'available' ? null : i.assigned,
          last_update: new Date().toISOString(),
        };
      }
      return i;
    });

    onUpdateItems(updated);
    onAddLog(item.id, 'status_reversal', `${detailsMsg}. (Previous status was ${prevStatus}).`);
    addToast(`Status toggled safely: ${prevStatus} ➔ ${newStatus}`, 'success');
  };

  // Native CSV template generator and download helper
  const downloadTemplateCSV = () => {
    const csvContent =
      'id,name,type,status,assigned,district,notes\n' +
      'TAB-1024,Samsung Galaxy Tab A8,tablet,available,,mbarara,Screen cracked\n' +
      'PHO-1277,iPhone 12,phone,in-use,Sarah Namale,Gulu,new battery\n' +
      'CHA-3321,Fast Charger Block,charger,maintenance,,mbarara,Pin bent\n' +
      'BAG-9901,Backpack,bag,retired,,Kagadi,Strap replacement';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'rtv_inventory_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Template CSV downloaded.', 'info');
  };

  // CSV parsing and validation
  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCsvError(null);
    setCsvPreview([]);
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

        // Split text by lines
        const lines = text.split(/\r?\n/).map(line => {
          // Robust line parser that respects quoted commas
          const result = [];
          let current = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              result.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          result.push(current.trim());
          return result;
        }).filter(line => line.length > 0 && line.some(cell => cell !== ''));

        if (lines.length < 2) {
          setCsvError('CSV file appears empty or missing rows.');
          return;
        }

        // Validate Header Columns
        const headers = lines[0].map(h => h.toLowerCase());
        const requiredHeaders = ['id', 'name', 'type', 'status', 'district', 'assigned', 'notes'];
        
        const isHeaderValid = requiredHeaders.every(req => headers.includes(req));
        if (!isHeaderValid) {
          setCsvError('Invalid CSV columns. Required: id, name, type, status, district, assigned, notes');
          return;
        }

        // Store first 5 preview rows (excluding headers)
        const previewRows = lines.slice(1, 6);
        setCsvPreview(previewRows);

      } catch (err) {
        setCsvError('Unable to process the file structure. Please use the official download template.');
      }
    };
    reader.readAsText(file);
  };

  // Proceed with bulk insertions
  const submitBulkUpload = () => {
    if (!csvFile) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/).map(line => {
          const result = [];
          let current = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              result.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          result.push(current.trim());
          return result;
        }).filter(line => line.length > 0 && line.some(cell => cell !== ''));

        const headers = lines[0].map(h => h.toLowerCase());
        const getIdx = (name: string) => headers.indexOf(name);

        const idIdx = getIdx('id');
        const nameIdx = getIdx('name');
        const typeIdx = getIdx('type');
        const statusIdx = getIdx('status');
        const districtIdx = getIdx('district');
        const assignedIdx = getIdx('assigned');
        const notesIdx = getIdx('notes');

        const existingIds = new Set(items.map(i => i.id.toLowerCase()));
        const newAssets: InventoryItem[] = [];
        let skippedCount = 0;
        let insertedCount = 0;

        for (let i = 1; i < lines.length; i++) {
          const row = lines[i];
          if (row.length < requiredColumnsLength) continue;

          const rowId = row[idIdx]?.trim();
          const rowName = row[nameIdx]?.trim();
          
          if (!rowName) {
            skippedCount++;
            continue; // Name is required
          }

          // Check for empty or duplicate ID
          let finalId = rowId;
          const matchedType = (row[typeIdx]?.trim().toLowerCase() || 'tablet') as ItemType;

          // Normalize type value against active categories dynamically
          const activeCatNames = categoriesList.map(c => c.name.toLowerCase());
          const typeVal = activeCatNames.includes(matchedType) ? matchedType : 'other';

          if (!finalId) {
            // Auto generate prefix, e.g. "tablet" -> "TAB", "power-bank" -> "PWB"
            let prefix = 'AST';
            if (typeVal === 'power-bank') {
              prefix = 'PWB';
            } else if (typeVal.length >= 3) {
              prefix = typeVal.substring(0, 3).toUpperCase();
            }
            finalId = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
          }

          // Skip if duplicate exists in the original list or in the newly added list
          if (existingIds.has(finalId.toLowerCase()) || newAssets.some(na => na.id.toLowerCase() === finalId.toLowerCase())) {
            skippedCount++;
            continue;
          }

          // Parse status safely
          const validStatuses: ItemStatus[] = ['available', 'in-use', 'pending-approval', 'maintenance', 'retired', 'pending-transfer'];
          const matchedStatus = (row[statusIdx]?.trim().toLowerCase() || 'available') as ItemStatus;
          const statusVal = validStatuses.includes(matchedStatus) ? matchedStatus : 'available';

          const newAsset: InventoryItem = {
            id: finalId,
            name: rowName,
            type: typeVal,
            status: statusVal,
            district: row[districtIdx]?.trim() || 'mbarara',
            assigned: row[assignedIdx]?.trim() === '' ? null : row[assignedIdx]?.trim(),
            notes: row[notesIdx]?.trim() || '',
            last_update: new Date().toISOString(),
          };

          newAssets.push(newAsset);
          insertedCount++;
        }

        if (insertedCount > 0) {
          onUpdateItems([...newAssets, ...items]);
          
          // Log bulk import action
          newAssets.forEach(v => {
            onAddLog(
              v.id,
              'creation',
              `Asset added via Bulk CSV Import. Name: ${v.name}, status: ${v.status}, district: ${v.district}`
            );
          });

          addToast(`Bulk import succeeded! Imported: ${insertedCount}, Skipped/Duplicates: ${skippedCount}`, 'success');
        } else {
          addToast(`No assets were imported. All ${skippedCount} rows skipped or duplicate.`, 'warning');
        }

        closeBulkModal();
      } catch (err) {
        addToast('Error reading the CSV file structure.', 'error');
      }
    };
    reader.readAsText(csvFile);
  };

  const closeBulkModal = () => {
    setIsBulkModalOpen(false);
    setCsvFile(null);
    setCsvError(null);
    setCsvPreview([]);
  };

  const requiredColumnsLength = 2; // Minimally must have id & name columns mapped

  // Filtrations & Searches
  const filteredItems = items.filter(item => {
    const attributesValueSearch = item.attributes 
      ? Object.values(item.attributes).some(v => String(v || '').toLowerCase().includes(searchTerm.toLowerCase()))
      : false;

    const matchSearch =
      item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      attributesValueSearch;

    const matchType = typeFilter === 'all' || item.type === typeFilter;
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;

    return matchSearch && matchType && matchStatus;
  });  const statusTags: Record<string, { badge: string; text: string; icon: React.ReactNode }> = {
    available: { badge: 'bg-green-100 text-green-700 border-green-200', text: 'Available', icon: <Check className="w-3 h-3" /> },
    'in-use': { badge: 'bg-blue-100 text-blue-700 border-blue-200', text: 'In Use', icon: null },
    'pending-approval': { badge: 'bg-amber-100 text-amber-700 border-amber-200', text: 'Pending Approval', icon: null },
    maintenance: { badge: 'bg-orange-100 text-orange-700 border-orange-200', text: 'Maintenance', icon: <Wrench className="w-3 h-3" /> },
    retired: { badge: 'bg-slate-100 text-slate-600 border-slate-205', text: 'Retired', icon: <AlertTriangle className="w-3 h-3 text-red-500" /> },
    'pending-transfer': { badge: 'bg-purple-100 text-purple-700 border-purple-200', text: 'In Transit', icon: null },
  };

  return (
    <div id="inventory-view" className="space-y-6 animate-fade-in relative">
      {/* Header operations bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Inventory Assets</h1>
          <p className="text-slate-500 text-sm mt-1">Super Admin controls for catalog registry, individual audits and bulk imports.</p>
        </div>
        
        {/* Core CTA Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            id="btn-download-template-main"
            onClick={downloadTemplateCSV}
            className="inline-flex items-center gap-2 px-4 py-2 text-indigo-650 rounded-lg border border-indigo-200 bg-indigo-50/35 hover:bg-indigo-50/60 text-xs font-semibold shadow-sm transition-all duration-150 cursor-pointer animate-fade-in"
            title="Download CSV asset inventory template"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV Template</span>
          </button>

          <button
            type="button"
            id="btn-trigger-bulk-upload"
            onClick={() => setIsBulkModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-slate-600 rounded-lg border border-slate-250 bg-white hover:bg-slate-50 text-xs font-semibold shadow-sm transition-all duration-150 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Bulk CSV Upload</span>
          </button>
          
          <button
            type="button"
            id="btn-trigger-add-item"
            style={{ contentVisibility: 'auto' }}
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-lg shadow-blue-500/10 transition-all duration-150 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Registry Asset</span>
          </button>
        </div>
      </div>

      {/* Searching & Query Filtering blocks */}
      <div id="inventory-filters" className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        {/* Text query search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
          <input
            id="inventory-search-input"
            type="text"
            className="w-full bg-slate-50 border border-slate-250 rounded-lg py-1.5 pl-9 pr-4 text-slate-750 text-sm placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans"
            placeholder="Search by ID, name or item type..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Dropdown Type Filter */}
        <div>
          <select
            id="inventory-filter-type"
            className="w-full bg-slate-50 border border-slate-250 rounded-lg py-1.5 px-3 text-slate-600 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">Categories: Show All Types</option>
            {categoriesList.map(cat => (
              <option key={cat.id} value={cat.name}>{cat.name}</option>
            ))}
          </select>
        </div>

        {/* Dropdown Status Filter */}
        <div>
          <select
            id="inventory-filter-status"
            className="w-full bg-slate-50 border border-slate-250 rounded-lg py-1.5 px-3 text-slate-600 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Status: Show All States</option>
            <option value="available">Available</option>
            <option value="in-use">In Use</option>
            <option value="pending-approval">Pending Approval</option>
            <option value="maintenance">Maintenance</option>
            <option value="retired">Retired</option>
            <option value="pending-transfer">Pending Transfer</option>
          </select>
        </div>
      </div>

      {/* Inventory Catalog Table Display */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto min-w-full">
          <table id="inventory-registry-table" className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/60 border-b border-slate-100">
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">ID</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Asset Name</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Type</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Status Tag</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Assigned To</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">District</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Modified At</th>
                <th className="px-6 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    <p className="font-semibold text-slate-600 mb-1">No matching assets found.</p>
                    <p className="text-xs">Try adjusting your filters or search keywords.</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const tag = statusTags[item.status] || { badge: 'bg-slate-100 text-slate-800 border-slate-200', text: item.status, icon: null };
                  return (
                    <tr key={item.id} id={`asset-row-${item.id}`} className="hover:bg-slate-50/40 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs font-semibold text-blue-600 whitespace-nowrap">{item.id}</td>
                      <td className="px-6 py-4 font-medium text-slate-850 max-w-xs">
                        <div className="font-semibold text-slate-850 leading-snug">{item.name}</div>
                        {item.attributes && Object.keys(item.attributes).length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1 select-none">
                            {Object.entries(item.attributes).map(([k, v]) => v && (
                              <span key={k} className="inline-flex items-center bg-slate-50 border border-slate-150 text-slate-500 text-[10px] px-1.5 py-0.2 rounded font-sans font-medium">
                                {k}: {v}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-500 whitespace-nowrap">{item.type}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${tag.badge}`}>
                          {tag.icon}
                          <span>{tag.text}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {item.assigned ? (
                           <span className="font-medium text-slate-700 inline-flex items-center gap-1.5">
                             <UserPlus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                             <span>{item.assigned}</span>
                           </span>
                        ) : (
                          <span className="text-xs text-slate-300 font-mono italic">None</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600 font-medium capitalize whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{item.district}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-slate-400 whitespace-nowrap">
                        {new Date(item.last_update).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Reversal trigger */}
                          <button
                            type="button"
                            id={`btn-reverse-status-${item.id}`}
                            onClick={() => handleReverseStatus(item)}
                            className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg border border-transparent hover:border-blue-100 transition-colors cursor-pointer"
                            title="Quick Toggle Status (in-use / maintenance ⇋ available)"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          
                          {/* Edit trigger */}
                          <button
                            type="button"
                            id={`btn-edit-${item.id}`}
                            onClick={() => openEditModal(item)}
                            className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors cursor-pointer"
                            title="Edit Asset Details"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          
                          {/* Delete Trigger */}
                          <button
                            type="button"
                            id={`btn-delete-${item.id}`}
                            onClick={() => setItemToDelete(item)}
                            className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors cursor-pointer"
                            title="Delete Asset permanently"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Table summary count */}
        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium font-sans">
          <span>Displaying {filteredItems.length} of {items.length} registered system assets</span>
          <span>HQ: Central Warehouse (mbarara)</span>
        </div>
      </div>

      {/* CRUD Add & Edit Modal Dialog Form */}
      {isFormModalOpen && (
        <div
          id="asset-form-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
          onClick={(e) => {
            if (formModalRef.current && !formModalRef.current.contains(e.target as Node)) {
              closeFormModal();
            }
          }}
        >
          <div
            id="asset-form-dialog"
            ref={formModalRef}
            className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden transform transition-all scale-100 animate-scale-up"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-105">
              <h3 className="font-bold text-slate-800 text-lg">
                {editingItem ? `Edit Asset Registry Entry: ${editingItem.id}` : 'Register New Inventory Asset'}
              </h3>
              <button
                type="button"
                id="btn-form-modal-close"
                onClick={closeFormModal}
                className="p-1 hover:bg-slate-55 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form content */}
            <form onSubmit={handleSaveItem} className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* ID input */}
                <div>
                  <label htmlFor="form-item-id" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    Asset ID <span className="text-slate-400 text-[10px] lowercase italic">(auto-gen if blank)</span>
                  </label>
                  <input
                    id="form-item-id"
                    type="text"
                    disabled={!!editingItem}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 text-slate-700 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono uppercase placeholder:text-slate-400 disabled:opacity-60 disabled:cursor-not-allowed"
                    placeholder="e.g. TAB-5892"
                    value={formId}
                    onChange={(e) => setFormId(e.target.value)}
                  />
                </div>

                {/* Name Input */}
                <div>
                  <label htmlFor="form-item-name" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Asset Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="form-item-name"
                    type="text"
                    required
                    className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-3 text-slate-700 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    placeholder="e.g. ThinkPad T14 AMD"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Type Selection */}
                <div>
                  <label htmlFor="form-item-type" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Category Type
                  </label>
                  <select
                    id="form-item-type"
                    className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-3 text-slate-605 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
                    value={formType}
                    onChange={(e) => {
                      const newType = e.target.value;
                      setFormType(newType);
                      const matchedCat = categoriesList.find(c => c.name === newType);
                      const initialAttrs: Record<string, string> = {};
                      if (matchedCat) {
                        matchedCat.attributes.forEach(attr => {
                          initialAttrs[attr] = '';
                        });
                      }
                      setFormAttributes(initialAttrs);
                    }}
                  >
                    {categoriesList.map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* Status Selection */}
                <div>
                  <label htmlFor="form-item-status" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Current Status
                  </label>
                  <select
                    id="form-item-status"
                    className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-3 text-slate-605 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as ItemStatus)}
                  >
                    <option value="available">Available</option>
                    <option value="in-use">In Use</option>
                    <option value="pending-approval">Pending Approval</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* District Input */}
                <div>
                  <label htmlFor="form-item-district" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>District Location</span>
                  </label>
                  <select
                    id="form-item-district"
                    required
                    className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-3 text-slate-705 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all capitalize font-semibold"
                    value={formDistrict}
                    onChange={(e) => setFormDistrict(e.target.value)}
                  >
                    {districts.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                {/* Assigned To Input */}
                <div>
                  <label htmlFor="form-item-assigned" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    <UserPlus className="w-3.5 h-3.5 text-slate-400" />
                    <span>Assigned Officer</span>
                  </label>
                  <input
                    id="form-item-assigned"
                    type="text"
                    className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-3 text-slate-705 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    placeholder="e.g. Denis Atwine"
                    value={formAssigned}
                    onChange={(e) => setFormAssigned(e.target.value)}
                  />
                </div>
              </div>

              {/* Dynamic device spec attributes fields block */}
              {formAttributes && Object.keys(formAttributes).length > 0 && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-3">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Device Specs Dynamic Schema</p>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(formAttributes).map(([attrName, attrVal]) => (
                      <div key={attrName}>
                        <label className="block text-[10.5px] font-bold text-slate-500 mb-1 leading-snug">{attrName}</label>
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-lg py-1 px-2.5 text-slate-700 text-xs focus:outline-none focus:border-blue-500 font-sans font-semibold placeholder:text-slate-350"
                          placeholder={`Enter ${attrName}`}
                          value={attrVal}
                          onChange={(e) => {
                            setFormAttributes(prev => ({
                              ...prev,
                              [attrName]: e.target.value
                            }));
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes Context */}
              <div>
                <label htmlFor="form-item-notes" className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Technical / Handover Notes
                </label>
                <textarea
                  id="form-item-notes"
                  rows={2}
                  className="w-full bg-white border border-slate-200 rounded-lg py-1.5 px-3 text-slate-705 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans resize-none"
                  placeholder="Provide history, diagnostic details or handoff descriptions..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                />
              </div>

              {/* Form buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  id="btn-form-download-template"
                  onClick={downloadTemplateCSV}
                  className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-blue-600 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  title="Download CSV upload template"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Template</span>
                </button>
                <div className="flex items-center gap-3.5">
                  <button
                    type="button"
                    id="btn-form-cancel"
                    onClick={closeFormModal}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-500 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    id="btn-form-submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shadow-lg shadow-blue-500/10"
                  >
                    {editingItem ? 'Save Asset Modifications' : 'Create Registry ID'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Upload Modal Dialog */}
      {isBulkModalOpen && (
        <div
          id="bulk-upload-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
          onClick={(e) => {
            if (bulkModalRef.current && !bulkModalRef.current.contains(e.target as Node)) {
              closeBulkModal();
            }
          }}
        >
          <div
            id="bulk-upload-dialog"
            ref={bulkModalRef}
            className="w-full max-w-xl bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden transform transition-all scale-100 animate-scale-up"
          >
            {/* Bulk Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-lg">Bulk Upload Assets Catalog</h3>
              </div>
              <button
                type="button"
                id="btn-bulk-modal-close"
                onClick={closeBulkModal}
                className="p-1 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Template Download Prompt */}
              <div className="bg-indigo-50/50 rounded-2xl p-4 border border-indigo-100/50 flex items-start gap-3 text-sm">
                <HelpCircle className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-indigo-950">CSV Template Guidance</p>
                  <p className="text-indigo-600 mt-1 mb-3.5 text-xs">
                    Please use the standardized columns: <code className="bg-indigo-100 px-1 py-0.5 rounded text-[11px] font-mono font-bold">id, name, type, status, district, assigned, notes</code>. Duplicate ids are omitted automatically.
                  </p>
                  <button
                    type="button"
                    id="btn-download-csv-template"
                    onClick={downloadTemplateCSV}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-indigo-200 hover:border-indigo-400 text-indigo-600 rounded-lg text-xs font-semibold transition-all shadow-sm cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV Template</span>
                  </button>
                </div>
              </div>

              {/* Upload Input Area */}
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 hover:border-indigo-400 transition-colors relative flex flex-col items-center justify-center text-center">
                <input
                  id="bulk-csv-input"
                  type="file"
                  accept=".csv"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleCSVUpload}
                />
                <FileSpreadsheet className="w-12 h-12 text-slate-350 mb-3" />
                <p className="text-sm font-semibold text-slate-700">Click or Drag & Drop your CSV file</p>
                <p className="text-xs text-slate-400 mt-1">Accepts standard formatted CSV file up to 5MB</p>
              </div>

              {csvError && (
                <div id="bulk-error-alert" className="p-4 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-3 text-rose-700 text-xs">
                  <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-rose-500" />
                  <span>{csvError}</span>
                </div>
              )}

              {/* CSV Upload Preview list (First 5 rows) */}
              {csvPreview.length > 0 && !csvError && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Check className="w-4 h-4 text-emerald-500" /> Pre-validation Preview (First 5 records to insert)
                  </h4>
                  <div className="border border-slate-100 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                          <th className="p-2 font-bold text-slate-400 font-mono">ID</th>
                          <th className="p-2 font-bold text-slate-400">Name</th>
                          <th className="p-2 font-bold text-slate-400">Type</th>
                          <th className="p-2 font-bold text-slate-400">Status</th>
                          <th className="p-2 font-bold text-slate-400">District</th>
                          <th className="p-2 font-bold text-slate-400">Assigned To</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 font-sans">
                        {csvPreview.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-2 font-mono text-slate-600 font-bold uppercase">{row[0] || 'Auto-gen'}</td>
                            <td className="p-2 font-medium text-slate-800 truncate max-w-[120px]">{row[1] || <span className="text-rose-500">Empty</span>}</td>
                            <td className="p-2 text-slate-500">{row[2] || 'Tablet'}</td>
                            <td className="p-2 text-slate-500 capitalize">{row[3] || 'available'}</td>
                            <td className="p-2 text-slate-550 capitalize">{row[4] || 'mbarara'}</td>
                            <td className="p-2 text-slate-500">{row[5] || 'None'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Bulk Footer Actions */}
            <div className="flex items-center justify-end gap-3.5 px-6 py-4 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                id="btn-bulk-cancel"
                onClick={closeBulkModal}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-lg text-xs font-semibold text-slate-500 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                id="btn-bulk-submit"
                disabled={!csvFile || !!csvError}
                onClick={submitBulkUpload}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer shadow-lg shadow-blue-500/10"
              >
                Index Selected Items
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        idPrefix="delete-asset"
        isOpen={!!itemToDelete}
        title="Confirm permanent deletion of Asset ID"
        message={`Are you absolutely sure you want to permanently delete asset ${itemToDelete?.id} ("${itemToDelete?.name}") from District ${itemToDelete?.district?.toUpperCase()}? This operation is completely audited, but irreversible.`}
        confirmText="Permanently Delete"
        cancelText="Cancel"
        onConfirm={handleDeleteItem}
        onClose={() => setItemToDelete(null)}
        isDangerous={true}
      />
    </div>
  );
};
