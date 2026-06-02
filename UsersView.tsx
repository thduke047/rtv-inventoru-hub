/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Edit,
  Trash2,
  Mail,
  UserCheck,
  Search,
  Eye,
  EyeOff,
  UserX,
  PlusCircle,
  X,
  Check,
  Download,
  Upload,
  FileSpreadsheet,
  AlertCircle,
  ShieldAlert,
  Sliders,
  CheckCircle,
  UserPlus,
  MapPin
} from 'lucide-react';
import { User, UserRole, UserSession } from './types';
import { getUsers, saveUsers, logAction, getDistricts } from '../db';

interface UsersViewProps {
  session: UserSession;
  addToast: (msg: string, type: 'success' | 'warning' | 'info' | 'error') => void;
}

export const UsersView: React.FC<UsersViewProps> = ({ session, addToast }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Custom sub-page / tab selection (defaulting to active role tab)
  const [activeTab, setActiveTab] = useState<UserRole>('Super Admin');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Bulk Upload states
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkCsvFile, setBulkCsvFile] = useState<File | null>(null);
  const [bulkCsvPreview, setBulkCsvPreview] = useState<any[]>([]);
  const [bulkError, setBulkError] = useState<string | null>(null);

  // Form states
  const [formUsername, setFormUsername] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('Supervisor');
  const [showPassword, setShowPassword] = useState(false);
  const [districts, setDistricts] = useState<string[]>([]);
  const [formDistrict, setFormDistrict] = useState('');

  // Load users and districts on mount
  useEffect(() => {
    setUsers(getUsers());
    setDistricts(getDistricts());
  }, []);

  // Listen to live database revisions (e.g. if districts are created in parallel)
  useEffect(() => {
    const handleUpdateChange = () => {
      setUsers(getUsers());
      setDistricts(getDistricts());
    };
    window.addEventListener('rtv_db_update', handleUpdateChange);
    return () => window.removeEventListener('rtv_db_update', handleUpdateChange);
  }, []);

  const openAddModal = () => {
    setEditingUser(null);
    setFormUsername('');
    setFormEmail('');
    setFormPassword('');
    setFormRole(activeTab);
    setFormDistrict('');
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const openEditModal = (user: User) => {
    // If Admin trying to edit Super Admin - block
    if (session.role === 'Admin' && user.role === 'Super Admin') {
      addToast('Security Block: Admins cannot modify Super Admin parameters.', 'error');
      return;
    }

    setEditingUser(user);
    setFormUsername(user.username);
    setFormEmail(user.email);
    setFormPassword(user.password);
    setFormRole(user.role);
    setFormDistrict(user.district || '');
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  const downloadCategoryTemplate = (type: 'Supervisor' | 'Data Collector') => {
    const csvContent =
      'username,email,password,district\n' +
      (type === 'Supervisor' 
        ? 'Grace Atim,gatim@rtv.gov.ug,Supervisor2026!,Mbarara\nMoses Mukasa,mmukasa@rtv.gov.ug,Supervisor255!,Kampala'
        : 'Sula Kigozi,skigozi@rtv.gov.ug,Collector2026!,Gulu\nJane Namara,jnamara@rtv.gov.ug,Collector255!,Jinja');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `rtv_${type.toLowerCase().replace(' ', '_')}_template.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`${type} CSV batch import template downloaded successfully.`, 'info');
  };

  // Parsing CSV function for Bulk Upload
  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBulkError(null);
    setBulkCsvPreview([]);
    const file = e.target.files?.[0];
    if (!file) return;

    setBulkCsvFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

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

        if (lines.length < 2) {
          setBulkError('Empty spreadsheet or file has header only.');
          return;
        }

        const headers = lines[0].map(h => h.toLowerCase());
        const usernameIdx = headers.indexOf('username');
        const emailIdx = headers.indexOf('email');
        const passwordIdx = headers.indexOf('password');
        const districtIdx = headers.indexOf('district');

        if (usernameIdx === -1 || emailIdx === -1) {
          setBulkError('Columns must include "username" and "email" exactly.');
          return;
        }

        const previewRows = [];
        for (let i = 1; i < Math.min(lines.length, 6); i++) {
          const row = lines[i];
          previewRows.push({
            username: row[usernameIdx] || '',
            email: row[emailIdx] || '',
            password: row[passwordIdx] || `${activeTab}2026!`,
            district: districtIdx !== -1 ? (row[districtIdx] || '') : ''
          });
        }

        setBulkCsvPreview(previewRows);
      } catch (err) {
        setBulkError('Failed to read CSV. Ensure standard Comma separated encoding.');
      }
    };
    reader.readAsText(file);
  };

  const submitBulkUpload = () => {
    if (!bulkCsvFile) {
      addToast('Please select a valid CSV spreadsheet first.', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) return;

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
        const usernameIdx = headers.indexOf('username');
        const emailIdx = headers.indexOf('email');
        const passwordIdx = headers.indexOf('password');
        const districtIdx = headers.indexOf('district');

        const currentUsers = getUsers();
        const addedUsers: User[] = [];
        let duplicateCount = 0;
        let invalidCount = 0;

        for (let i = 1; i < lines.length; i++) {
          const row = lines[i];
          if (row.length < 2) continue;

          const username = row[usernameIdx];
          const email = row[emailIdx];
          const password = (passwordIdx !== -1 && row[passwordIdx]) ? row[passwordIdx] : `${activeTab}2026!`;
          const district = (districtIdx !== -1 && row[districtIdx]) ? row[districtIdx] : undefined;

          if (!username || !email) {
            invalidCount++;
            continue;
          }

          // Email duplicate checks
          const isEmailDup = currentUsers.some(u => u.email.toLowerCase() === email.toLowerCase()) || 
                             addedUsers.some(u => u.email.toLowerCase() === email.toLowerCase());

          if (isEmailDup) {
            duplicateCount++;
            continue;
          }

          const nextNum = (currentUsers.length + addedUsers.length) > 0 
            ? Math.max(...[...currentUsers, ...addedUsers].map(u => parseInt(u.id.replace('USR-', '')) || 0)) + 1 
            : 1;
          const nextId = `USR-${String(nextNum).padStart(4, '0')}`;

          addedUsers.push({
            id: nextId,
            username,
            email,
            password,
            role: activeTab, // Auto-assign the active sub-page's role
            district: (activeTab === 'Supervisor' || activeTab === 'Data Collector') ? district : undefined,
            created_at: new Date().toISOString()
          });
        }

        if (addedUsers.length === 0) {
          addToast(`Import completed with 0 success (${duplicateCount} duplicates, ${invalidCount} invalid format ignored).`, 'warning');
          setIsBulkOpen(false);
          return;
        }

        const finalUsersList = [...currentUsers, ...addedUsers];
        saveUsers(finalUsersList);
        setUsers(finalUsersList);

        logAction('-', 'creation', `${session.role} imported batch of ${addedUsers.length} accounts for role ${activeTab}.`, session.username);
        addToast(`Registered ${addedUsers.length} ${activeTab} accounts from spreadsheet!`, 'success');
        setIsBulkOpen(false);
      } catch (err) {
        addToast('Technical issue compiling bulk import spreadsheet.', 'error');
      }
    };
    reader.readAsText(bulkCsvFile);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formUsername || !formEmail || !formPassword) {
      addToast('Please fill in all fields.', 'warning');
      return;
    }

    if ((formRole === 'Supervisor' || formRole === 'Data Collector') && !formDistrict) {
      addToast('Please select a District of Assignment.', 'warning');
      return;
    }

    if (session.role === 'Admin' && formRole === 'Super Admin') {
      addToast('Security Block: Admins cannot create Super Admin accounts.', 'error');
      return;
    }

    const currentUsers = getUsers();

    if (editingUser) {
      if (session.role === 'Admin' && editingUser.role === 'Super Admin') {
        addToast('Security Block: Admins cannot modify Super Admin parameters.', 'error');
        return;
      }
      // Edit User Action
      const updatedUsers = currentUsers.map(u => {
        if (u.id === editingUser.id) {
          return {
            ...u,
            username: formUsername,
            email: formEmail,
            password: formPassword,
            role: formRole,
            district: (formRole === 'Supervisor' || formRole === 'Data Collector') ? formDistrict : undefined
          };
        }
        return u;
      });

      saveUsers(updatedUsers);
      setUsers(updatedUsers);
      logAction('-', 'update', `${session.role} edited account parameters for User: ${formUsername} (${formRole}).`, session.username);
      addToast(`Updated user details for ${formUsername} successfully`, 'success');
    } else {
      // Create User Action
      // Check duplicate email
      const isEmailTaken = currentUsers.some(u => u.email.toLowerCase() === formEmail.toLowerCase());
      if (isEmailTaken) {
        addToast('Email address is already in use.', 'error');
        return;
      }

      const nextNum = currentUsers.length > 0 ? Math.max(...currentUsers.map(u => parseInt(u.id.replace('USR-', '')) || 0)) + 1 : 1;
      const nextId = `USR-${String(nextNum).padStart(4, '0')}`;

      const newUser: User = {
        id: nextId,
        username: formUsername,
        email: formEmail,
        password: formPassword,
        role: formRole,
        district: (formRole === 'Supervisor' || formRole === 'Data Collector') ? formDistrict : undefined,
        created_at: new Date().toISOString()
      };

      const updatedUsers = [...currentUsers, newUser];
      saveUsers(updatedUsers);
      setUsers(updatedUsers);
      logAction('-', 'creation', `${session.role} registered new credentials for User: ${formUsername} (${formRole}).`, session.username);
      addToast(`Created new user account for ${formUsername} (${formRole})`, 'success');
    }

    closeModal();
  };

  const handleDeleteUser = (user: User) => {
    if (user.email.toLowerCase() === session.email.toLowerCase()) {
      addToast('Security Block: You cannot delete your own logged-in user credentials.', 'error');
      return;
    }

    if (session.role === 'Admin' && user.role === 'Super Admin') {
      addToast('Security Block: Admins are not permitted to delete Super Admin credentials.', 'error');
      return;
    }

    if (confirm(`Are you sure you want to delete the user account for "${user.username}"?`)) {
      const currentUsers = getUsers();
      const updatedUsers = currentUsers.filter(u => u.id !== user.id);
      saveUsers(updatedUsers);
      setUsers(updatedUsers);
      logAction('-', 'deletion', `${session.role} revoked access and deleted user credentials for: ${user.username}.`, session.username);
      addToast(`Revoked access and deleted user account: ${user.username}`, 'success');
    }
  };

  // Filter users based on active subpage (role tab) and search query
  const filteredUsers = users.filter(user => {
    // Exact match for selected role tab
    if (user.role !== activeTab) return false;

    // Search query constraint
    const matchesSearch = 
      user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.id.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const getRoleTheme = (role: UserRole) => {
    switch (role) {
      case 'Super Admin':
        return { bg: 'bg-[#E3F9F5] text-[#0A5C4C] border-[#B7ECE2]', label: 'Super Admin' };
      case 'Admin':
        return { bg: 'bg-blue-50 text-blue-800 border-blue-200', label: 'Admin' };
      case 'Supervisor':
        return { bg: 'bg-purple-50 text-purple-800 border-purple-200', label: 'Supervisor' };
      case 'Data Collector':
        return { bg: 'bg-amber-50 text-amber-800 border-amber-200', label: 'Data Collector' };
    }
  };

  // Stats Counters
  const countSuperAdmin = users.filter(u => u.role === 'Super Admin').length;
  const countAdmin = users.filter(u => u.role === 'Admin').length;
  const countSupervisor = users.filter(u => u.role === 'Supervisor').length;
  const countDataCollector = users.filter(u => u.role === 'Data Collector').length;

  const rolesAvailable: UserRole[] = ['Super Admin', 'Admin', 'Supervisor', 'Data Collector'];

  const theme = getRoleTheme(activeTab);

  return (
    <div id="users-view" className="space-y-6">
      
      {/* Title page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Users className="w-7 h-7 text-blue-600" />
            <span>User Management</span>
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Super Administrative workspace to audit, append, or modify active personnel credentials.
          </p>
        </div>

        {/* Action Panel for Active subpage Tab */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          
          {/* Supervisor & Data Collector bulk actions */}
          {(activeTab === 'Supervisor' || activeTab === 'Data Collector') && (
            <>
              <button
                type="button"
                id={`btn-dl-template-${activeTab.toLowerCase().replace(' ', '-')}`}
                onClick={() => downloadCategoryTemplate(activeTab as 'Supervisor' | 'Data Collector')}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-205 hover:border-slate-350 text-slate-600 hover:text-slate-800 rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer"
                title={`Download standard CSV batch template for ${activeTab}s`}
              >
                <Download className="w-3.5 h-3.5 text-slate-550 shrink-0" />
                <span className="hidden md:inline">Download Template</span>
              </button>

              <button
                type="button"
                id={`btn-bulk-import-${activeTab.toLowerCase().replace(' ', '-')}`}
                onClick={() => {
                  setBulkCsvFile(null);
                  setBulkCsvPreview([]);
                  setBulkError(null);
                  setIsBulkOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-250 rounded-lg text-xs font-semibold shadow-sm transition-all cursor-pointer"
                title={`Perform Batch Import for ${activeTab}s`}
              >
                <Upload className="w-3.5 h-3.5 text-slate-550 shrink-0" />
                <span>Bulk Spreadsheet Import</span>
              </button>
            </>
          )}

          {/* Regular Single Provision Button */}
          {!(session.role === 'Admin' && activeTab === 'Super Admin') && (
            <button
              type="button"
              id="btn-add-user"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-lg shadow-blue-500/10 transition-all duration-150 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Provision {activeTab}</span>
            </button>
          )}
        </div>
      </div>

      {/* Role metrics bar & tab bar combined */}
      <div className="bg-white rounded-2xl border border-slate-150 p-1.5 shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {rolesAvailable.map((role) => {
            const isActive = activeTab === role;
            const count = 
              role === 'Super Admin' ? countSuperAdmin :
              role === 'Admin' ? countAdmin :
              role === 'Supervisor' ? countSupervisor : countDataCollector;

            return (
              <button
                key={role}
                type="button"
                onClick={() => {
                  setActiveTab(role);
                  setSearchTerm('');
                }}
                className={`py-3.5 px-4 rounded-xl flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 ${
                  isActive 
                    ? 'bg-blue-600/10 border border-blue-200/50 text-blue-750' 
                    : 'bg-white hover:bg-slate-50 border border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <span className={`text-2xl font-black ${isActive ? 'text-blue-705' : 'text-slate-800'}`}>{count}</span>
                <span className="text-xs font-bold tracking-tight mt-0.5">{role}s</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Security alert context for regular admins viewing super admin sub-page */}
      {session.role === 'Admin' && activeTab === 'Super Admin' && (
        <div className="p-4 bg-slate-50 border border-slate-200/60 rounded-xl flex items-start gap-3.5 text-xs text-slate-550 leading-relaxed shadow-sm">
          <ShieldAlert className="w-5 h-5 text-[#0A5C4C] shrink-0" />
          <div>
            <strong className="font-bold text-slate-800 block mb-0.5">Role Level Restriction Notice</strong>
            Accounts under this directory correspond to Super Administrators. Direct modification, deletion, or creation of Super Admin credentials requires a Super Admin privilege level.
          </div>
        </div>
      )}

      {/* Filters, query search, sub-actions */}
      <div id="users-filters-row" className="bg-white p-4.5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-450" />
          <input
            id="user-search-input"
            type="text"
            className="w-full bg-slate-50 border border-slate-205 rounded-xl py-2 pl-10 pr-4 text-slate-750 text-sm placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans"
            placeholder={`Search active ${activeTab}s...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Users DataTable filtered by selected tab sub-page */}
      <div className="bg-white rounded-2xl border border-slate-150 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table id="users-table" className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-55/60 text-[11px] font-bold uppercase text-slate-400 tracking-widest leading-none">
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Email Address</th>
                <th className="px-6 py-4">Status & Permissions</th>
                <th className="px-6 py-4">Registered Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center text-slate-450 italic bg-white font-medium">
                    No active {activeTab} accounts found matching current query.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const isSelf = user.email.toLowerCase() === session.email.toLowerCase();
                  return (
                    <tr
                      key={user.id}
                      id={`user-row-${user.id}`}
                      className="hover:bg-slate-50/25 transition-colors"
                    >
                      <td className="px-6 py-4 font-mono font-bold text-slate-500 whitespace-nowrap">{user.id}</td>
                      <td className="px-6 py-4 font-semibold text-slate-800 whitespace-nowrap flex flex-wrap items-center gap-2">
                        <span>{user.username}</span>
                        {isSelf && (
                          <span className="bg-blue-600/10 text-blue-750 text-[10px] px-2 py-0.5 rounded-full font-bold">You</span>
                        )}
                        {user.district && (
                          <span className="bg-indigo-50 border border-indigo-150 text-indigo-750 text-[10px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 capitalize">
                            <MapPin className="w-3 h-3 text-indigo-500" />
                            <span>{user.district}</span>
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-650 whitespace-nowrap">{user.email}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${theme.bg}`}>
                          {theme.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-400 whitespace-nowrap">
                        {new Date(user.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        
                        {/* Security check: If current session is Admin, they cannot edit/delete Super Admins on sub-page list */}
                        {(session.role === 'Admin' && user.role === 'Super Admin') ? (
                          <span className="text-[10px] text-slate-400 font-bold bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 select-none uppercase">🔒 Immutable</span>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              id={`btn-edit-user-${user.id}`}
                              onClick={() => openEditModal(user)}
                              className="p-1.5 hover:bg-slate-150 text-slate-500 hover:text-slate-800 rounded-lg transition-colors cursor-pointer"
                              title={`Edit details for ${user.username}`}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              id={`btn-delete-user-${user.id}`}
                              onClick={() => handleDeleteUser(user)}
                              disabled={isSelf}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isSelf ? 'opacity-25 cursor-not-allowed text-slate-300' : 'hover:bg-rose-50 text-slate-450 hover:text-rose-600'
                              }`}
                              title={isSelf ? 'Cannot delete self' : `Revoke access of ${user.username}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal for adding/editing a user */}
      {isModalOpen && (
        <div id="user-form-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={closeModal} />
          
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-100">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-blue-600" />
                <span>{editingUser ? 'Edit User Credentials' : `Provision ${activeTab}`}</span>
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="p-1 hover:bg-slate-150 text-slate-400 hover:text-slate-650 rounded-lg transition"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username Input */}
              <div>
                <label className="block text-slate-500 text-[10.5px] font-bold uppercase tracking-wider mb-1.5">
                  Officer Username
                </label>
                <input
                  type="text"
                  required
                  className="w-full bg-slate-50 border border-slate-205 rounded-xl py-2 px-3.5 text-slate-750 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans"
                  placeholder="e.g. John Bosco"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                />
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-slate-500 text-[10.5px] font-bold uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  className="w-full bg-slate-50 border border-slate-205 rounded-xl py-2 px-3.5 text-slate-750 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans"
                  placeholder="e.g. jbosco@rtv.gov.ug"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-slate-500 text-[10.5px] font-bold uppercase tracking-wider mb-1.5">
                  Password Key
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="w-full bg-slate-50 border border-slate-205 rounded-xl py-2 px-3.5 text-slate-750 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-sans"
                    placeholder="••••••••"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-605"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Selected Role (Locked to current active sub-page to align with requested architecture layout) */}
              <div>
                <label className="block text-slate-500 text-[10.5px] font-bold uppercase tracking-wider mb-1.5">
                  Assigned Department / Position
                </label>
                <select
                  disabled={!!editingUser}
                  className="w-full bg-slate-50 border border-slate-205 rounded-xl py-2 px-3.5 text-slate-600 text-sm focus:outline-none focus:border-blue-500 transition-all font-bold disabled:opacity-50 disabled:bg-slate-100"
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as UserRole)}
                >
                  {session.role === 'Super Admin' && (
                    <option value="Super Admin">Super Admin</option>
                  )}
                  <option value="Admin">Admin</option>
                  <option value="Supervisor">Supervisor</option>
                  <option value="Data Collector">Data Collector</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">
                  {formRole === 'Super Admin' && 'Full system configuration access. Complete privileges under all tabs.'}
                  {formRole === 'Admin' && 'Logistics & audit viewing with user creations. Cannot reverse administrative logs or modify Super Admins.'}
                  {formRole === 'Supervisor' && 'Read/write inventory items & logistics logs. No users registry or central settings access.'}
                  {formRole === 'Data Collector' && 'Field staff log. Data Collectors do not have permission to interactively load this Admin console.'}
                </p>
              </div>

              {/* District of Assignment Selection */}
              {(formRole === 'Supervisor' || formRole === 'Data Collector') && (
                <div>
                  <label htmlFor="form-user-district" className="block text-slate-500 text-[10.5px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>District of Assignment</span>
                  </label>
                  <select
                    id="form-user-district"
                    required
                    className="w-full bg-slate-55 border border-slate-205 rounded-xl py-2 px-3.5 text-slate-700 text-sm focus:outline-none focus:border-indigo-500 transition-all font-semibold capitalize"
                    value={formDistrict}
                    onChange={(e) => setFormDistrict(e.target.value)}
                  >
                    <option value="">-- Choose District Region --</option>
                    {districts.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end pt-4 border-t border-slate-100 gap-2.5">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-500 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-lg shadow-blue-500/15 inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editingUser ? 'Save Actions' : 'Authorize Provisioning'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Upload Spreadsheet Import Modal */}
      {isBulkOpen && (
        <div id="bulk-upload-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setIsBulkOpen(false)} />
          
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 w-full max-w-xl relative p-6 z-10 animate-in fade-in zoom-in-95 duration-100 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600" />
                <span>Bulk Spreadsheet Import ({activeTab}s)</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsBulkOpen(false)}
                className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Draggable Zone Container */}
            <div className="border-2 border-dashed border-slate-205 rounded-2xl p-8 hover:border-indigo-400 transition-colors relative flex flex-col items-center justify-center text-center bg-slate-50/50">
              <input
                id="bulk-csv-input"
                type="file"
                accept=".csv"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                onChange={handleCSVUpload}
              />
              <FileSpreadsheet className="w-12 h-12 text-slate-350 mb-3" />
              <p className="text-sm font-semibold text-slate-700">Click or Drag & Drop your CSV spreadsheet</p>
              <p className="text-xs text-slate-400 mt-1">Accepts comma separated .csv sheets up to 4MB</p>
            </div>

            {bulkError && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="w-4.5 h-4.5 text-rose-500 shrink-0 mt-0.5" />
                <span>{bulkError}</span>
              </div>
            )}

            {/* Preview Section */}
            {bulkCsvPreview.length > 0 && !bulkError && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                  <CheckCircle className="w-4 h-4 text-emerald-500" /> Pre-validation Preview
                </h4>
                <div className="border border-slate-150 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-slate-450 font-bold font-mono">
                        <th className="p-2 pl-4">Username</th>
                        <th className="p-2">Email Address</th>
                        <th className="p-2">Auto Password Key</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans text-slate-600">
                      {bulkCsvPreview.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/30">
                          <td className="p-2 pl-4 font-semibold text-slate-850">{row.username}</td>
                          <td className="p-2 text-slate-650">{row.email}</td>
                          <td className="p-2 font-mono text-[10px] text-slate-405">{row.password}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Layout Guidelines & template downloader info */}
            <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl text-[11px] text-slate-500 space-y-1 leading-relaxed">
              <strong className="font-bold text-slate-700 block mb-1">Expected Standard Columns Structure:</strong>
              <div className="font-mono text-[10px] bg-slate-100 p-1.5 px-2.5 rounded border border-slate-200 select-all mb-1">
                username,email,password
              </div>
              <div>Columns are parsed case-insensitively. All users uploaded via this process are automatically registered with the role <strong>{activeTab}</strong>.</div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => downloadCategoryTemplate(activeTab as 'Supervisor' | 'Data Collector')}
                className="inline-flex items-center gap-1 px-3 py-2 bg-white border border-indigo-150 hover:border-indigo-300 text-indigo-650 rounded-xl text-xs font-semibold shadow-sm transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Reference Template</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsBulkOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-500 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!!bulkError || bulkCsvPreview.length === 0}
                  onClick={submitBulkUpload}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-blue-500/15 flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Execute Batch Provisioning</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
