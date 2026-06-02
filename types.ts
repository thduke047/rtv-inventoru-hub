/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ItemType = string;

export type ItemStatus = 'available' | 'in-use' | 'pending-approval' | 'maintenance' | 'retired' | 'pending-transfer';

export interface InventoryItem {
  id: string; // e.g. TAB-1234
  name: string;
  type: ItemType;
  status: ItemStatus;
  assigned: string | null;
  district: string;
  notes: string;
  last_update: string; // ISO String
  attributes?: Record<string, string>; // Dinamic specific attributes e.g. { "RAM": "16GB" }
}

export interface MovementLog {
  id: string;
  item_id: string;
  action: 'creation' | 'update' | 'deletion' | 'transfer_initiated' | 'transfer_reversed' | 'assignment' | 'assignment_reversed' | 'status_reversal';
  details: string;
  actor: string;
  timestamp: string; // ISO String
}

export type UserRole = 'Super Admin' | 'Admin' | 'Supervisor' | 'Data Collector';

export interface UserSession {
  isLoggedIn: boolean;
  username: string;
  role: UserRole;
  email: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: string;
  district?: string;
}

export interface Category {
  id: string;
  name: string;
  attributes: string[]; // e.g. ["RAM", "Storage", "Processor"]
}

export interface SystemSettings {
  systemName: string;
  sessionTimeout: number; // in minutes
}

export interface TransferRecord {
  id: string;
  item_id: string;
  item_name: string;
  from_district: string;
  to_district: string;
  status: 'pending' | 'approved' | 'reversed';
  initiated_by: string;
  date: string; // ISO String
}
