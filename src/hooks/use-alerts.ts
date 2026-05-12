'use client';

import { useState, useEffect, useCallback } from 'react';
import { getEntries, getExits } from '@/lib/data-store';

export interface StockAlert {
  id: string;
  materialName: string;
  currentStock: number;
  minThreshold: number;
  severity: 'low' | 'critical' | 'out';
  message: string;
  timestamp: string;
  read: boolean;
}

const STORAGE_KEY = 'warehouse_alerts';
const DEFAULT_THRESHOLD = 10;

// Calculate stock for a material
export function calculateStock(materialName: string): number {
  const entries = getEntries();
  const exits = getExits();
  
  const totalIn = entries
    .filter(e => e.materialName === materialName)
    .reduce((sum, e) => sum + e.quantity, 0);
    
  const totalOut = exits
    .filter(e => e.materialName === materialName)
    .reduce((sum, e) => sum + e.quantity, 0);
    
  return totalIn - totalOut;
}

// Get all materials with their stock levels
export function getAllMaterialsStock(): { name: string; stock: number }[] {
  const entries = getEntries();
  const materials = new Set<string>();
  entries.forEach(e => materials.add(e.materialName));
  
  return Array.from(materials).map(name => ({
    name,
    stock: calculateStock(name),
  }));
}

// Check for low stock alerts
export function checkStockAlerts(threshold: number = DEFAULT_THRESHOLD): StockAlert[] {
  const materials = getAllMaterialsStock();
  const alerts: StockAlert[] = [];
  
  materials.forEach(({ name, stock }) => {
    if (stock === 0) {
      alerts.push({
        id: `out-${name}`,
        materialName: name,
        currentStock: 0,
        minThreshold: threshold,
        severity: 'out',
        message: `المادة "${name}" نفدت من المخزن (الرصيد: 0)`,
        timestamp: new Date().toISOString(),
        read: false,
      });
    } else if (stock <= threshold / 2) {
      alerts.push({
        id: `critical-${name}`,
        materialName: name,
        currentStock: stock,
        minThreshold: threshold,
        severity: 'critical',
        message: `المادة "${name}" في وضع حرج (الرصيد: ${stock})`,
        timestamp: new Date().toISOString(),
        read: false,
      });
    } else if (stock <= threshold) {
      alerts.push({
        id: `low-${name}`,
        materialName: name,
        currentStock: stock,
        minThreshold: threshold,
        severity: 'low',
        message: `المادة "${name}" على وشك النفاد (الرصيد: ${stock})`,
        timestamp: new Date().toISOString(),
        read: false,
      });
    }
  });
  
  return alerts;
}

// Get saved alerts from storage
export function getSavedAlerts(): StockAlert[] {
  if (typeof window === 'undefined') return [];
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

// Save alerts to storage
export function saveAlerts(alerts: StockAlert[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
}

// Mark alert as read
export function markAlertAsRead(alertId: string): void {
  const alerts = getSavedAlerts();
  const updated = alerts.map(a => 
    a.id === alertId ? { ...a, read: true } : a
  );
  saveAlerts(updated);
}

// Clear all alerts
export function clearAllAlerts(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

// Delete specific alert
export function deleteAlert(alertId: string): void {
  const alerts = getSavedAlerts();
  const filtered = alerts.filter(a => a.id !== alertId);
  saveAlerts(filtered);
}

// Custom hook for alerts
export function useAlerts(threshold: number = DEFAULT_THRESHOLD) {
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const refreshAlerts = useCallback(() => {
    const newAlerts = checkStockAlerts(threshold);
    const saved = getSavedAlerts();
    
    // Merge new alerts with saved, keeping read status
    const merged = newAlerts.map(newAlert => {
      const savedAlert = saved.find(s => s.id === newAlert.id);
      return savedAlert ? { ...newAlert, read: savedAlert.read } : newAlert;
    });
    
    setAlerts(merged);
    saveAlerts(merged);
    setUnreadCount(merged.filter(a => !a.read).length);
  }, [threshold]);
  
  useEffect(() => {
    refreshAlerts();
    // Check every 5 minutes
    const interval = setInterval(refreshAlerts, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [refreshAlerts]);
  
  const markAsRead = useCallback((alertId: string) => {
    markAlertAsRead(alertId);
    setAlerts(prev => prev.map(a => 
      a.id === alertId ? { ...a, read: true } : a
    ));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);
  
  const markAllAsRead = useCallback(() => {
    const updated = alerts.map(a => ({ ...a, read: true }));
    saveAlerts(updated);
    setAlerts(updated);
    setUnreadCount(0);
  }, [alerts]);
  
  const removeAlert = useCallback((alertId: string) => {
    deleteAlert(alertId);
    setAlerts(prev => {
      const filtered = prev.filter(a => a.id !== alertId);
      setUnreadCount(filtered.filter(a => !a.read).length);
      return filtered;
    });
  }, []);
  
  return {
    alerts,
    unreadCount,
    refreshAlerts,
    markAsRead,
    markAllAsRead,
    removeAlert,
  };
}
