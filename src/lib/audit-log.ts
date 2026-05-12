'use client';

import { generateId } from '@/lib/utils';

export type AuditAction = 
  | 'entry_created' 
  | 'entry_updated' 
  | 'entry_deleted'
  | 'exit_created'
  | 'exit_updated'
  | 'exit_deleted'
  | 'login'
  | 'logout';

export interface AuditLogEntry {
  id: string;
  action: AuditAction;
  entityType: 'entry' | 'exit' | 'user';
  entityId?: string;
  userId: string;
  username: string;
  userName: string;
  details: string;
  timestamp: string;
  ipAddress?: string;
}

const STORAGE_KEY = 'warehouse_audit_log';
const MAX_LOG_ENTRIES = 1000;

// Get all audit logs
export function getAuditLogs(): AuditLogEntry[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

// Add audit log entry
export function addAuditLog(
  action: AuditAction,
  entityType: 'entry' | 'exit' | 'user',
  entityId: string | undefined,
  userId: string,
  username: string,
  userName: string,
  details: string
): AuditLogEntry {
  const logs = getAuditLogs();
  
  const newLog: AuditLogEntry = {
    id: generateId(),
    action,
    entityType,
    entityId,
    userId,
    username,
    userName,
    details,
    timestamp: new Date().toISOString(),
  };
  
  // Add to beginning (newest first)
  logs.unshift(newLog);
  
  // Keep only last MAX_LOG_ENTRIES
  if (logs.length > MAX_LOG_ENTRIES) {
    logs.splice(MAX_LOG_ENTRIES);
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  return newLog;
}

// Filter logs by action type
export function filterAuditLogsByAction(action: AuditAction): AuditLogEntry[] {
  return getAuditLogs().filter(log => log.action === action);
}

// Filter logs by user
export function filterAuditLogsByUser(userId: string): AuditLogEntry[] {
  return getAuditLogs().filter(log => log.userId === userId);
}

// Filter logs by date range
export function filterAuditLogsByDate(startDate: string, endDate: string): AuditLogEntry[] {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  
  return getAuditLogs().filter(log => {
    const logDate = new Date(log.timestamp).getTime();
    return logDate >= start && logDate <= end;
  });
}

// Get recent logs
export function getRecentAuditLogs(limit: number = 50): AuditLogEntry[] {
  return getAuditLogs().slice(0, limit);
}

// Clear all logs (admin only)
export function clearAuditLogs(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

// Get action label in Arabic
export function getActionLabel(action: AuditAction): string {
  const labels: Record<AuditAction, string> = {
    'entry_created': 'إنشاء إدخال مخزني',
    'entry_updated': 'تعديل إدخال مخزني',
    'entry_deleted': 'حذف إدخال مخزني',
    'exit_created': 'إنشاء إخراج مخزني',
    'exit_updated': 'تعديل إخراج مخزني',
    'exit_deleted': 'حذف إخراج مخزني',
    'login': 'تسجيل دخول',
    'logout': 'تسجيل خروج',
  };
  return labels[action] || action;
}

// Get action icon/color
export function getActionStyle(action: AuditAction): { color: string; bgColor: string } {
  if (action.includes('created')) {
    return { color: 'text-emerald-600', bgColor: 'bg-emerald-100' };
  }
  if (action.includes('updated')) {
    return { color: 'text-blue-600', bgColor: 'bg-blue-100' };
  }
  if (action.includes('deleted')) {
    return { color: 'text-red-600', bgColor: 'bg-red-100' };
  }
  return { color: 'text-slate-600', bgColor: 'bg-slate-100' };
}
