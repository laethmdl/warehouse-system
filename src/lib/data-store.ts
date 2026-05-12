'use client';

import { WarehouseEntry, WarehouseExit, User, Movement, DashboardStats, SUPPLIERS, RECIPIENTS } from '@/types';
import { generateId } from '@/lib/utils';
import { addAuditLog } from '@/lib/audit-log';

export const STORAGE_KEYS = {
  ENTRIES: 'warehouse_entries',
  EXITS: 'warehouse_exits',
  USERS: 'warehouse_users',
  CURRENT_USER: 'warehouse_current_user',
  MATERIALS: 'warehouse_materials',
  INVENTORY: 'warehouse_inventory',
};

// Initial admin user
const INITIAL_USERS: User[] = [
  {
    id: generateId(),
    username: 'admin',
    password: 'admin123',
    role: 'admin',
    name: 'مدير النظام',
    isActive: true,
  },
  {
    id: generateId(),
    username: 'keeper',
    password: 'keeper123',
    role: 'warehouse_keeper',
    name: 'أمين المخزن',
    isActive: true,
  },
];

// Initialize storage
export function initializeStorage(): void {
  if (typeof window === 'undefined') return;
  
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ENTRIES)) {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.EXITS)) {
    localStorage.setItem(STORAGE_KEYS.EXITS, JSON.stringify([]));
  }
}

// Entries
export function getEntries(): WarehouseEntry[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.ENTRIES);
  return data ? JSON.parse(data) : [];
}

export function saveEntry(entry: Omit<WarehouseEntry, 'id' | 'createdAt' | 'updatedAt'>): WarehouseEntry {
  const entries = getEntries();
  const newEntry: WarehouseEntry = {
    ...entry,
    id: generateId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  entries.push(newEntry);
  localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  
  // Add audit log
  const currentUser = getCurrentUser();
  if (currentUser) {
    addAuditLog(
      'entry_created',
      'entry',
      newEntry.id,
      currentUser.id,
      currentUser.username,
      currentUser.name,
      `إنشاء إدخال مخزني: ${newEntry.materialName} - كمية: ${newEntry.quantity} ${newEntry.unit} - رقم: ${newEntry.documentNumber}`
    );
  }
  
  return newEntry;
}

export function updateEntry(id: string, updates: Partial<WarehouseEntry>): WarehouseEntry | null {
  const entries = getEntries();
  const index = entries.findIndex(e => e.id === id);
  if (index === -1) return null;
  
  const oldEntry = entries[index];
  entries[index] = {
    ...oldEntry,
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  
  // Add audit log
  const currentUser = getCurrentUser();
  if (currentUser) {
    addAuditLog(
      'entry_updated',
      'entry',
      id,
      currentUser.id,
      currentUser.username,
      currentUser.name,
      `تعديل إدخال مخزني: ${entries[index].materialName} - رقم: ${entries[index].documentNumber}`
    );
  }
  
  return entries[index];
}

export function deleteEntry(id: string): boolean {
  const entries = getEntries();
  const entryToDelete = entries.find(e => e.id === id);
  const filtered = entries.filter(e => e.id !== id);
  if (filtered.length === entries.length) return false;
  localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(filtered));
  
  // Add audit log
  const currentUser = getCurrentUser();
  if (currentUser && entryToDelete) {
    addAuditLog(
      'entry_deleted',
      'entry',
      id,
      currentUser.id,
      currentUser.username,
      currentUser.name,
      `حذف إدخال مخزني: ${entryToDelete.materialName} - رقم: ${entryToDelete.documentNumber}`
    );
  }
  
  return true;
}

export function getEntryById(id: string): WarehouseEntry | null {
  return getEntries().find(e => e.id === id) || null;
}

export function searchEntries(documentNumber: string): WarehouseEntry[] {
  return getEntries().filter(e => e.documentNumber.includes(documentNumber));
}

// Exits
export function getExits(): WarehouseExit[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.EXITS);
  return data ? JSON.parse(data) : [];
}

export function saveExit(exit: Omit<WarehouseExit, 'id' | 'createdAt' | 'updatedAt'>): WarehouseExit {
  const exits = getExits();
  const newExit: WarehouseExit = {
    ...exit,
    id: generateId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  exits.push(newExit);
  localStorage.setItem(STORAGE_KEYS.EXITS, JSON.stringify(exits));
  
  // Add audit log
  const currentUser = getCurrentUser();
  if (currentUser) {
    addAuditLog(
      'exit_created',
      'exit',
      newExit.id,
      currentUser.id,
      currentUser.username,
      currentUser.name,
      `إنشاء إخراج مخزني: ${newExit.materialName} - كمية: ${newExit.quantity} ${newExit.unit} - رقم: ${newExit.documentNumber}`
    );
  }
  
  return newExit;
}

export function updateExit(id: string, updates: Partial<WarehouseExit>): WarehouseExit | null {
  const exits = getExits();
  const index = exits.findIndex(e => e.id === id);
  if (index === -1) return null;
  
  exits[index] = {
    ...exits[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEYS.EXITS, JSON.stringify(exits));
  
  // Add audit log
  const currentUser = getCurrentUser();
  if (currentUser) {
    addAuditLog(
      'exit_updated',
      'exit',
      id,
      currentUser.id,
      currentUser.username,
      currentUser.name,
      `تعديل إخراج مخزني: ${exits[index].materialName} - رقم: ${exits[index].documentNumber}`
    );
  }
  
  return exits[index];
}

export function deleteExit(id: string): boolean {
  const exits = getExits();
  const exitToDelete = exits.find(e => e.id === id);
  const filtered = exits.filter(e => e.id !== id);
  if (filtered.length === exits.length) return false;
  localStorage.setItem(STORAGE_KEYS.EXITS, JSON.stringify(filtered));
  
  // Add audit log
  const currentUser = getCurrentUser();
  if (currentUser && exitToDelete) {
    addAuditLog(
      'exit_deleted',
      'exit',
      id,
      currentUser.id,
      currentUser.username,
      currentUser.name,
      `حذف إخراج مخزني: ${exitToDelete.materialName} - رقم: ${exitToDelete.documentNumber}`
    );
  }
  
  return true;
}

export function getExitById(id: string): WarehouseExit | null {
  return getExits().find(e => e.id === id) || null;
}

export function searchExits(documentNumber: string): WarehouseExit[] {
  return getExits().filter(e => e.documentNumber.includes(documentNumber));
}

// Users
export function getUsers(): User[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEYS.USERS);
  return data ? JSON.parse(data) : [];
}

export function saveUser(user: Omit<User, 'id'>): User {
  const users = getUsers();
  const newUser: User = {
    ...user,
    id: generateId(),
  };
  users.push(newUser);
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  return newUser;
}

export function updateUser(id: string, updates: Partial<User>): User | null {
  const users = getUsers();
  const index = users.findIndex(u => u.id === id);
  if (index === -1) return null;
  
  users[index] = { ...users[index], ...updates };
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  return users[index];
}

export function deleteUser(id: string): boolean {
  const users = getUsers();
  const filtered = users.filter(u => u.id !== id);
  if (filtered.length === users.length) return false;
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(filtered));
  return true;
}

export function getUserByUsername(username: string): User | null {
  return getUsers().find(u => u.username === username) || null;
}

// Auth
export function setCurrentUser(user: User | null): void {
  if (typeof window === 'undefined') return;
  if (user) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  }
}

export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') return null;
  const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  return data ? JSON.parse(data) : null;
}

export function login(username: string, password: string): User | null {
  const user = getUserByUsername(username);
  if (user && user.password === password && user.isActive) {
    setCurrentUser(user);
    return user;
  }
  return null;
}

export function logout(): void {
  setCurrentUser(null);
}

// Movements
export function getAllMovements(): Movement[] {
  const entries = getEntries();
  const exits = getExits();
  
  const entryMovements: Movement[] = entries.map(e => ({
    id: e.id,
    type: 'entry',
    documentNumber: e.documentNumber,
    date: e.date,
    party: SUPPLIERS[e.supplier] || e.supplierName,
    materialName: e.materialName,
    quantity: e.quantity,
    unit: e.unit,
    notes: e.notes,
  }));
  
  const exitMovements: Movement[] = exits.map(e => ({
    id: e.id,
    type: 'exit',
    documentNumber: e.documentNumber,
    date: e.date,
    party: RECIPIENTS[e.recipient] || e.recipientName,
    materialName: e.materialName,
    quantity: e.quantity,
    unit: e.unit,
    notes: e.notes,
  }));
  
  return [...entryMovements, ...exitMovements].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

export function getDashboardStats(): DashboardStats {
  const entries = getEntries();
  const exits = getExits();
  const movements = getAllMovements();
  
  // Calculate materials in
  const materialsInMap = new Map<string, number>();
  entries.forEach(e => {
    const current = materialsInMap.get(e.materialName) || 0;
    materialsInMap.set(e.materialName, current + e.quantity);
  });
  
  // Calculate materials out
  const materialsOutMap = new Map<string, number>();
  exits.forEach(e => {
    const current = materialsOutMap.get(e.materialName) || 0;
    materialsOutMap.set(e.materialName, current + e.quantity);
  });
  
  return {
    totalEntries: entries.length,
    totalExits: exits.length,
    recentMovements: movements.slice(0, 10),
    materialsIn: Array.from(materialsInMap.entries())
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5),
    materialsOut: Array.from(materialsOutMap.entries())
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5),
  };
}

// Reports
export function filterEntriesByDate(startDate: string, endDate: string): WarehouseEntry[] {
  return getEntries().filter(e => {
    const date = new Date(e.date);
    return date >= new Date(startDate) && date <= new Date(endDate);
  });
}

export function filterExitsByDate(startDate: string, endDate: string): WarehouseExit[] {
  return getExits().filter(e => {
    const date = new Date(e.date);
    return date >= new Date(startDate) && date <= new Date(endDate);
  });
}

export function filterEntriesBySupplier(supplier: string): WarehouseEntry[] {
  return getEntries().filter(e => e.supplier === supplier);
}

export function filterExitsByRecipient(recipient: string): WarehouseExit[] {
  return getExits().filter(e => e.recipient === recipient);
}

export function filterEntriesByMaterial(materialName: string): WarehouseEntry[] {
  return getEntries().filter(e => 
    e.materialName.toLowerCase().includes(materialName.toLowerCase())
  );
}

export function filterExitsByMaterial(materialName: string): WarehouseExit[] {
  return getExits().filter(e => 
    e.materialName.toLowerCase().includes(materialName.toLowerCase())
  );
}

// Get unique materials
export function getUniqueMaterials(): string[] {
  const entries = getEntries();
  const exits = getExits();
  const materials = new Set<string>();
  
  entries.forEach(e => materials.add(e.materialName));
  exits.forEach(e => materials.add(e.materialName));
  
  return Array.from(materials).sort();
}

// Calculate available stock for a material
export function getAvailableStock(materialName: string, excludeExitId?: string): number {
  const entries = getEntries();
  const exits = getExits();
  
  // Calculate total entries for this material
  const totalEntries = entries
    .filter(e => e.materialName === materialName)
    .reduce((sum, e) => sum + e.quantity, 0);
  
  // Calculate total exits for this material (excluding the current exit if editing)
  const totalExits = exits
    .filter(e => e.materialName === materialName && (!excludeExitId || e.id !== excludeExitId))
    .reduce((sum, e) => sum + e.quantity, 0);
  
  return totalEntries - totalExits;
}

// Check if exit quantity is valid
export function validateExitQuantity(materialName: string, quantity: number, excludeExitId?: string): { valid: boolean; available: number } {
  const available = getAvailableStock(materialName, excludeExitId);
  return {
    valid: quantity <= available,
    available
  };
}
