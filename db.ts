/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { InventoryItem, MovementLog, SystemSettings, UserSession, User, Category } from './types';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const STORAGE_KEYS = {
  INVENTORY: 'rtv_inventory_items',
  LOGS: 'rtv_movement_logs',
  SETTINGS: 'rtv_system_settings',
  SESSION: 'rtv_user_session',
  USERS: 'rtv_users_registry',
  CATEGORIES: 'rtv_categories_registry',
  DISTRICTS: 'rtv_districts_registry',
};

const DEFAULT_USERS: User[] = [
  {
    id: 'USR-0001',
    username: 'asingwiremartin3',
    email: 'admin@rtv.gov.ug',
    password: 'SuperAdmin2026!',
    role: 'Super Admin',
    created_at: '2026-06-01T12:00:00Z',
  },
  {
    id: 'USR-0002',
    username: 'admin_joe',
    email: 'admin_joe@rtv.gov.ug',
    password: 'Admin2026!',
    role: 'Admin',
    created_at: '2026-06-01T12:00:00Z',
  },
  {
    id: 'USR-0003',
    username: 'supervisor_alice',
    email: 'supervisor@rtv.gov.ug',
    password: 'Supervisor2026!',
    role: 'Supervisor',
    created_at: '2026-06-01T12:00:00Z',
  },
];

const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'CAT-1',
    name: 'tablet',
    attributes: ['Screen Size', 'OS Version'],
  },
  {
    id: 'CAT-2',
    name: 'phone',
    attributes: ['Storage Capacity', 'Cam Resolution'],
  },
  {
    id: 'CAT-3',
    name: 'charger',
    attributes: ['Wattage', 'Connector Type'],
  },
  {
    id: 'CAT-4',
    name: 'bag',
    attributes: ['Waterproof', 'Compartments Count'],
  },
  {
    id: 'CAT-5',
    name: 'power-bank',
    attributes: ['Capacity mAh', 'Output Ports Count'],
  },
  {
    id: 'CAT-6',
    name: 'other',
    attributes: ['Model specifications', 'Accessory Details'],
  },
];

const DEFAULT_ITEMS: InventoryItem[] = [
  {
    id: 'TAB-1021',
    name: 'Samsung Galaxy Tab A9',
    type: 'tablet',
    status: 'available',
    assigned: null,
    district: 'mbarara',
    notes: 'Primary store checkout. Ready for deployment.',
    last_update: '2026-06-01T10:30:00Z',
  },
  {
    id: 'PHO-2341',
    name: 'iPhone 12 Pro Max',
    type: 'phone',
    status: 'in-use',
    assigned: 'John Doe',
    district: 'Kampala',
    notes: 'Assigned to regional coordinator for Kampala field offices.',
    last_update: '2026-05-28T14:15:00Z',
  },
  {
    id: 'CHA-3928',
    name: 'Anker USB-C Wall Charger 45W',
    type: 'charger',
    status: 'maintenance',
    assigned: null,
    district: 'mbarara',
    notes: 'Power pins replacement required. Scheduled for IT checkup.',
    last_update: '2026-06-01T16:45:00Z',
  },
  {
    id: 'BAG-4412',
    name: 'Waterproof Laptop Backpack Elite',
    type: 'bag',
    status: 'pending-approval',
    assigned: 'Alice Nsubuga',
    district: 'Jinja',
    notes: 'Executive deployment replacement bag request pending admin validation.',
    last_update: '2026-06-02T11:00:00Z',
  },
  {
    id: 'TAB-5021',
    name: 'iPad Air 5th Gen (Wi-Fi)',
    type: 'tablet',
    status: 'available',
    assigned: null,
    district: 'mbarara',
    notes: 'Mbarara main store batch. Perfect working condition.',
    last_update: '2026-05-20T09:00:00Z',
  },
  {
    id: 'TAB-6129',
    name: 'Lenovo Tab M10 Plus',
    type: 'tablet',
    status: 'pending-transfer',
    assigned: null,
    district: 'Gulu',
    notes: 'Heading to northern regional headquarters in Gulu.',
    last_update: '2026-06-02T12:00:00Z',
  },
  {
    id: 'PWB-7891',
    name: 'Anker PowerCore 20k mAh',
    type: 'power-bank',
    status: 'retired',
    assigned: null,
    district: 'mbarara',
    notes: 'Decommissioned due to chemical swelling and general failure.',
    last_update: '2026-05-02T08:30:00Z',
  },
  {
    id: 'CHA-1122',
    name: 'Apple 20W Fast Charger Block',
    type: 'charger',
    status: 'available',
    assigned: null,
    district: 'Kampala',
    notes: 'Warehouse spare block. Fast charging compatible.',
    last_update: '2026-05-29T17:00:00Z',
  },
  {
    id: 'OTH-6712',
    name: 'UGreen Protective Tablet Cover Case',
    type: 'other',
    status: 'available',
    assigned: null,
    district: 'mbarara',
    notes: 'Warehouse backup protective sleeve. Clean condition.',
    last_update: '2026-05-30T15:20:00Z',
  },
];

const DEFAULT_LOGS: MovementLog[] = [
  {
    id: 'LOG-0001',
    item_id: 'LAP-7891',
    action: 'creation',
    details: 'Initial inventory entry in Mbarara database Catalog',
    actor: 'Super Admin',
    timestamp: '2026-05-02T08:30:00Z',
  },
  {
    id: 'LOG-0002',
    item_id: 'TAB-5021',
    action: 'creation',
    details: 'Added iPad Air 5th Gen to Mbarara store',
    actor: 'Super Admin',
    timestamp: '2026-05-20T09:00:00Z',
  },
  {
    id: 'LOG-0003',
    item_id: 'LAP-2341',
    action: 'assignment',
    details: 'Assigned ThinkPad L14 to John Doe in Kampala district',
    actor: 'Super Admin',
    timestamp: '2026-05-28T14:15:00Z',
  },
  {
    id: 'LOG-0004',
    item_id: 'DES-1122',
    action: 'creation',
    details: 'Added All-in-One Desktop and registered to Kampala Front Counter',
    actor: 'Super Admin',
    timestamp: '2026-05-29T17:00:00Z',
  },
  {
    id: 'LOG-0005',
    item_id: 'PHO-6712',
    action: 'creation',
    details: 'Registered Galaxy A34 in Mbarara reserve inventory',
    actor: 'Super Admin',
    timestamp: '2026-05-30T15:20:00Z',
  },
  {
    id: 'LOG-0006',
    item_id: 'TAB-1021',
    action: 'creation',
    details: 'Registered Galaxy Tab A9 at Mbarara Store',
    actor: 'Super Admin',
    timestamp: '2026-06-01T10:30:00Z',
  },
  {
    id: 'LOG-0007',
    item_id: 'DES-3928',
    action: 'update',
    details: 'Flagged Dell Optiplex for maintenance: Hard drive replacement required',
    actor: 'Super Admin',
    timestamp: '2026-06-01T16:45:00Z',
  },
  {
    id: 'LOG-0008',
    item_id: 'PHO-4412',
    action: 'update',
    details: 'Assigned Pixel 8 Pro to Alice Nsubuga in Jinja, status changed to pending-approval',
    actor: 'Super Admin',
    timestamp: '2026-06-02T11:00:00Z',
  },
  {
    id: 'LOG-0009',
    item_id: 'TAB-6129',
    action: 'transfer_initiated',
    details: 'Transfer of Lenovo Tab M10 initiated from Mbarara store to Gulu. Destination set to Gulu.',
    actor: 'Super Admin',
    timestamp: '2026-06-02T12:00:00Z',
  },
];

const DEFAULT_SETTINGS: SystemSettings = {
  systemName: 'RTV Inventory Hub',
  sessionTimeout: 30, // 30 minutes
};

// Supabase configuration - uses Vite env vars when available.
const SUPABASE_PROJECT_REF = 'ldikyexmhzesqogewrux'; // provided project id
const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || `https://${SUPABASE_PROJECT_REF}.supabase.co`;
const SUPABASE_ANON_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

let supabase: SupabaseClient | null = null;
if (SUPABASE_ANON_KEY && SUPABASE_URL) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (e) {
    supabase = null;
  }
}

async function trySyncFromSupabase() {
  if (!supabase) return;

  try {
    // Attempt to load common tables if they exist. If a table is missing, ignore the error.
    const { data: invData } = await supabase.from('inventory').select('*');
    if (invData && Array.isArray(invData) && invData.length > 0) {
      localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(invData));
    }

    const { data: logsData } = await supabase.from('movement_logs').select('*');
    if (logsData && Array.isArray(logsData) && logsData.length > 0) {
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logsData));
    }

    const { data: usersData } = await supabase.from('users').select('*');
    if (usersData && Array.isArray(usersData) && usersData.length > 0) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(usersData));
    }

    const { data: categoriesData } = await supabase.from('categories').select('*');
    if (categoriesData && Array.isArray(categoriesData) && categoriesData.length > 0) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categoriesData));
    }

    const { data: settingsData } = await supabase.from('system_settings').select('*');
    if (settingsData && Array.isArray(settingsData) && settingsData.length > 0) {
      // expect single row, take first
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settingsData[0]));
    }
  } catch (err) {
    // Ignore Supabase errors silently; localStorage remains primary fallback.
    // console.debug('Supabase sync failed', err);
  }
}

// Initialize DB safely
export function initializeDB(force: boolean = false): void {
  const existingInv = localStorage.getItem(STORAGE_KEYS.INVENTORY);
  let hasLegacyItems = false;
  if (existingInv) {
    try {
      const itemsList = JSON.parse(existingInv);
      hasLegacyItems = Array.isArray(itemsList) && (
        itemsList.some(item => item.type === 'Laptop' || item.type === 'Tablet') ||
        itemsList.some(item => item.attributes && 'Battery Life' in item.attributes)
      );
    } catch {
      hasLegacyItems = true;
    }
  }

  if (force || !existingInv || hasLegacyItems) {
    // Add default attributes to some default items
    const enrichedItems = DEFAULT_ITEMS.map(item => {
      if (item.type === 'phone') {
        return {
          ...item,
          attributes: { 'Storage Capacity': '128GB', 'Cam Resolution': '48MP' }
        };
      }
      if (item.type === 'tablet') {
        return {
          ...item,
          attributes: { 'Screen Size': '10.9 inches' }
        };
      }
      return item;
    });
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(enrichedItems));
    
    // Also reset categories registry to match the user's categories exactly
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
  }
  if (force || !localStorage.getItem(STORAGE_KEYS.LOGS)) {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(DEFAULT_LOGS));
  }
  if (force || !localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  }
  if (force || !localStorage.getItem(STORAGE_KEYS.USERS)) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
  } else {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
      const hasLegacy = stored.some((u: any) => u.role === 'Manager' || u.role === 'Technician');
      if (hasLegacy) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
        // Clear active session to force fresh login with new roles
        localStorage.removeItem(STORAGE_KEYS.SESSION);
      }
    } catch {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
    }
  }
  if (force || !localStorage.getItem(STORAGE_KEYS.CATEGORIES)) {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
  }
  if (force || !localStorage.getItem(STORAGE_KEYS.DISTRICTS)) {
    localStorage.setItem(STORAGE_KEYS.DISTRICTS, JSON.stringify(['Mbarara', 'Kampala', 'Gulu', 'Jinja']));
  }

  // If Supabase client is configured, attempt a background sync from remote state.
  void trySyncFromSupabase();
}

// Low-level helper to trigger standard custom events when database changes
// to achieve "real-time" update simulations flawlessly!
function notifyDBChanged() {
  window.dispatchEvent(new Event('rtv_db_update'));
}

export function getInventory(): InventoryItem[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.INVENTORY);
  return data ? JSON.parse(data) : [];
}

export function saveInventory(items: InventoryItem[]): void {
  localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(items));
  notifyDBChanged();
}

export function getLogs(): MovementLog[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.LOGS);
  return data ? JSON.parse(data) : [];
}

export function saveLogs(logs: MovementLog[]): void {
  localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  notifyDBChanged();
}

export function getSettings(): SystemSettings {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
  return data ? JSON.parse(data) : DEFAULT_SETTINGS;
}

export function saveSettings(settings: SystemSettings): void {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  notifyDBChanged();
}

export function getSession(): UserSession | null {
  const data = localStorage.getItem(STORAGE_KEYS.SESSION);
  if (!data) return null;
  
  // Check session expiry
  try {
    const parsed = JSON.parse(data);
    const loginTime = parsed.loginTime;
    const timeoutMin = parsed.sessionTimeout || 30;
    if (loginTime && (Date.now() - loginTime > timeoutMin * 60 * 1000)) {
      // Session expired!
      localStorage.removeItem(STORAGE_KEYS.SESSION);
      return null;
    }
    return parsed.session;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession | null, timeoutMinutes: number = 30): void {
  if (session) {
    const sessionData = {
      session,
      loginTime: Date.now(),
      sessionTimeout: timeoutMinutes,
    };
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(sessionData));
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
  notifyDBChanged();
}

// Unified log action
export function logAction(
  item_id: string,
  action: MovementLog['action'],
  details: string,
  actor: string = 'Super Admin'
): void {
  const logs = getLogs();
  const nextLogNum = logs.length > 0 ? Math.max(...logs.map(l => parseInt(l.id.replace('LOG-', '')) || 0)) + 1 : 1;
  const nextId = `LOG-${String(nextLogNum).padStart(4, '0')}`;
  
  const newLog: MovementLog = {
    id: nextId,
    item_id,
    action,
    details,
    actor,
    timestamp: new Date().toISOString(),
  };
  
  saveLogs([newLog, ...logs]); // recent first
}

export function resetDatabase(): void {
  initializeDB(true);
  notifyDBChanged();
}

// User Management database services
export function getUsers(): User[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.USERS);
  return data ? JSON.parse(data) : [];
}

export function saveUsers(users: User[]): void {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  notifyDBChanged();
}

// Category Management database services
export function getCategories(): Category[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
  return data ? JSON.parse(data) : [];
}

export function saveCategories(categories: Category[]): void {
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  notifyDBChanged();
}

// District Management services
export function getDistricts(): string[] {
  initializeDB();
  const data = localStorage.getItem(STORAGE_KEYS.DISTRICTS);
  return data ? JSON.parse(data) : ['Mbarara', 'Kampala', 'Gulu', 'Jinja'];
}

export function saveDistricts(districts: string[]): void {
  localStorage.setItem(STORAGE_KEYS.DISTRICTS, JSON.stringify(districts));
  notifyDBChanged();
}
