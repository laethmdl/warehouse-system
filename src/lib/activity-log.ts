export interface ActivityLog {
  id: string;
  timestamp: string;
  action: 'create' | 'update' | 'delete' | 'print' | 'export';
  entity: string;
  entityId: string;
  details: string;
  userName?: string;
  ipAddress?: string;
}

const STORAGE_KEY = 'activity_logs';

export const activityLogService = {
  /**
   * Log an activity
   */
  log: (action: ActivityLog['action'], entity: string, entityId: string, details: string) => {
    const logs = activityLogService.getLogs();
    const newLog: ActivityLog = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      action,
      entity,
      entityId,
      details,
      userName: 'مستخدم النظام', // Can be replaced with actual user name from auth
    };
    
    logs.unshift(newLog);
    
    // Keep only last 1000 logs
    if (logs.length > 1000) {
      logs.pop();
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  },

  /**
   * Get all activity logs
   */
  getLogs: (): ActivityLog[] => {
    const logs = localStorage.getItem(STORAGE_KEY);
    return logs ? JSON.parse(logs) : [];
  },

  /**
   * Get logs by entity type
   */
  getLogsByEntity: (entity: string): ActivityLog[] => {
    const logs = activityLogService.getLogs();
    return logs.filter(log => log.entity === entity);
  },

  /**
   * Get logs by action type
   */
  getLogsByAction: (action: ActivityLog['action']): ActivityLog[] => {
    const logs = activityLogService.getLogs();
    return logs.filter(log => log.action === action);
  },

  /**
   * Get logs by date range
   */
  getLogsByDateRange: (startDate: string, endDate: string): ActivityLog[] => {
    const logs = activityLogService.getLogs();
    return logs.filter(log => {
      const logDate = new Date(log.timestamp);
      return logDate >= new Date(startDate) && logDate <= new Date(endDate);
    });
  },

  /**
   * Clear all logs
   */
  clearLogs: () => {
    localStorage.removeItem(STORAGE_KEY);
  },

  /**
   * Export logs to CSV
   */
  exportToCSV: () => {
    const logs = activityLogService.getLogs();
    const headers = ['التاريخ', 'العملية', 'الكيان', 'معرف الكيان', 'التفاصيل', 'المستخدم'];
    const rows = logs.map(log => [
      new Date(log.timestamp).toLocaleString('ar-SA'),
      log.action === 'create' ? 'إنشاء' : 
      log.action === 'update' ? 'تعديل' : 
      log.action === 'delete' ? 'حذف' : 
      log.action === 'print' ? 'طباعة' : 'تصدير',
      log.entity,
      log.entityId,
      log.details,
      log.userName || 'مستخدم النظام'
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `سجل_العمليات_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  }
};
