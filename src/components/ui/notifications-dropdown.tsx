'use client';

import React, { useState } from 'react';
import { Bell, X, AlertTriangle, AlertCircle, PackageX, Check, Trash2 } from 'lucide-react';
import { StockAlert, useAlerts } from '@/hooks/use-alerts';
import { formatDistanceToNow } from '@/lib/utils';

interface NotificationsDropdownProps {
  threshold?: number;
}

export function NotificationsDropdown({ threshold = 10 }: NotificationsDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { alerts, unreadCount, markAllAsRead, removeAlert } = useAlerts(threshold);
  
  const getSeverityIcon = (severity: StockAlert['severity']) => {
    switch (severity) {
      case 'out':
        return <PackageX className="h-5 w-5 text-red-500" />;
      case 'critical':
        return <AlertTriangle className="h-5 w-5 text-orange-500" />;
      case 'low':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    }
  };
  
  const getSeverityClass = (severity: StockAlert['severity']) => {
    switch (severity) {
      case 'out':
        return 'bg-red-50 border-red-200';
      case 'critical':
        return 'bg-orange-50 border-orange-200';
      case 'low':
        return 'bg-yellow-50 border-yellow-200';
    }
  };
  
  const getSeverityLabel = (severity: StockAlert['severity']) => {
    switch (severity) {
      case 'out':
        return 'نفاد';
      case 'critical':
        return 'حرج';
      case 'low':
        return 'منخفض';
    }
  };
  
  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen && unreadCount > 0) {
            markAllAsRead();
          }
        }}
        className="relative p-2 rounded-xl hover:bg-[var(--surface-hover)] transition-all duration-200"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
      
      {/* Dropdown */}
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full mt-2 w-80 bg-[var(--surface)] rounded-xl shadow-2xl border border-[var(--border)] z-50 animate-fade-in overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-[var(--primary)]" />
                <h3 className="font-bold">التنبيهات</h3>
                {alerts.length > 0 && (
                  <span className="px-2 py-0.5 bg-[var(--primary)]/10 text-[var(--primary)] text-xs rounded-full">
                    {alerts.length}
                  </span>
                )}
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded hover:bg-[var(--surface-hover)] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            {/* Content */}
            <div className="max-h-80 overflow-y-auto">
              {alerts.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
                    <Check className="h-6 w-6 text-emerald-600" />
                  </div>
                  <p className="text-[#64748b]">لا توجد تنبيهات</p>
                  <p className="text-xs text-[#94a3b8] mt-1">جميع المواد بكميات كافية</p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-4 ${getSeverityClass(alert.severity)} ${!alert.read ? 'bg-opacity-80' : ''} group`}
                    >
                      <div className="flex gap-3">
                        <div className="flex-shrink-0 mt-0.5">
                          {getSeverityIcon(alert.severity)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className={`inline-block px-1.5 py-0.5 text-xs rounded ${
                                alert.severity === 'out' ? 'bg-red-100 text-red-700' :
                                alert.severity === 'critical' ? 'bg-orange-100 text-orange-700' :
                                'bg-yellow-100 text-yellow-700'
                              }`}>
                                {getSeverityLabel(alert.severity)}
                              </span>
                            </div>
                            <span className="text-xs text-[#94a3b8]">
                              {formatDistanceToNow(alert.timestamp)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-[#334155]">
                            {alert.message}
                          </p>
                          {!alert.read && (
                            <span className="inline-block w-2 h-2 bg-[var(--primary)] rounded-full mt-2" />
                          )}
                        </div>
                        <button
                          onClick={() => removeAlert(alert.id)}
                          className="flex-shrink-0 p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-black/5 transition-all"
                        >
                          <Trash2 className="h-4 w-4 text-[#94a3b8]" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {/* Footer */}
            {alerts.length > 0 && (
              <div className="p-3 border-t border-[var(--border)] bg-[var(--surface-hover)]/50">
                <button
                  onClick={() => {
                    alerts.forEach(a => removeAlert(a.id));
                  }}
                  className="w-full py-2 text-sm text-[#64748b] hover:text-red-500 transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  مسح جميع التنبيهات
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
