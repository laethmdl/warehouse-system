export interface Material {
  id: string;
  name: string;
  unit: string;
}

export interface WarehouseEntry {
  id: string;
  documentNumber: string;
  date: string;
  supplier: 'national_office' | 'donations' | 'purchases';
  supplierName: string;
  materialName: string;
  quantity: number;
  unit: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface WarehouseExit {
  id: string;
  documentNumber: string;
  date: string;
  recipient: 'director_office' | 'administrative' | 'technical' | 'national_office';
  recipientName: string;
  materialName: string;
  quantity: number;
  unit: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type MovementType = 'entry' | 'exit';

export interface Movement {
  id: string;
  type: MovementType;
  documentNumber: string;
  date: string;
  party: string;
  materialName: string;
  quantity: number;
  unit: string;
  notes: string;
}

export type UserRole = 'admin' | 'warehouse_keeper';

export interface User {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  name: string;
  isActive: boolean;
}

export interface DashboardStats {
  totalEntries: number;
  totalExits: number;
  recentMovements: Movement[];
  materialsIn: { name: string; quantity: number }[];
  materialsOut: { name: string; quantity: number }[];
}

export const SUPPLIERS = {
  national_office: 'مكتب وطني',
  donations: 'مهدات',
  purchases: 'مشتريات',
} as const;

export const RECIPIENTS = {
  director_office: 'مكتب مدير',
  administrative: 'الإداري',
  technical: 'الفني',
  national_office: 'مكتب وطني',
} as const;
