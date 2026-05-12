'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  ClipboardList,
  Search,
  Trash2,
  User,
  Package,
  ArrowDownLeft,
  ArrowUpRight,
  Edit,
  Plus,
  LogIn,
  LogOut,
  Download,
} from 'lucide-react';
import { 
  AuditLogEntry, 
  getAuditLogs, 
  clearAuditLogs, 
  getActionLabel, 
  getActionStyle,
  AuditAction,
} from '@/lib/audit-log';
import { formatDateTime, formatDistanceToNow } from '@/lib/utils';

const actionFilters: { value: AuditAction | 'all'; label: string }[] = [
  { value: 'all', label: 'جميع العمليات' },
  { value: 'entry_created', label: 'إنشاء إدخال' },
  { value: 'entry_updated', label: 'تعديل إدخال' },
  { value: 'entry_deleted', label: 'حذف إدخال' },
  { value: 'exit_created', label: 'إنشاء إخراج' },
  { value: 'exit_updated', label: 'تعديل إخراج' },
  { value: 'exit_deleted', label: 'حذف إخراج' },
  { value: 'login', label: 'تسجيل دخول' },
  { value: 'logout', label: 'تسجيل خروج' },
];

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<AuditAction | 'all'>('all');

  useEffect(() => {
    loadLogs();
  }, []);

  useEffect(() => {
    filterLogs();
  }, [logs, searchQuery, actionFilter]);

  const loadLogs = () => {
    setLogs(getAuditLogs());
  };

  const filterLogs = () => {
    let filtered = [...logs];

    // Filter by action type
    if (actionFilter !== 'all') {
      filtered = filtered.filter(log => log.action === actionFilter);
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        log =>
          log.userName.toLowerCase().includes(query) ||
          log.details.toLowerCase().includes(query) ||
          log.entityId?.toLowerCase().includes(query)
      );
    }

    setFilteredLogs(filtered);
  };

  const handleClearLogs = () => {
    if (confirm('هل أنت متأكد من مسح جميع السجلات؟')) {
      clearAuditLogs();
      loadLogs();
    }
  };

  const handleExport = () => {
    const data = filteredLogs.map(log => ({
      'الوقت': formatDateTime(log.timestamp),
      'المستخدم': log.userName,
      'العملية': getActionLabel(log.action),
      'النوع': log.entityType === 'entry' ? 'إدخال' : log.entityType === 'exit' ? 'إخراج' : 'مستخدم',
      'التفاصيل': log.details,
    }));

    const csv = convertToCSV(data);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `سجل_العمليات_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const convertToCSV = (data: Record<string, string>[]) => {
    if (data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const rows = data.map(row =>
      headers.map(header => `"${row[header]}"`).join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  };

  const getActionIcon = (action: AuditAction) => {
    if (action.includes('entry')) {
      return action.includes('created') ? (
        <Plus className="h-4 w-4" />
      ) : action.includes('deleted') ? (
        <Trash2 className="h-4 w-4" />
      ) : (
        <Edit className="h-4 w-4" />
      );
    }
    if (action.includes('exit')) {
      return action.includes('created') ? (
        <ArrowUpRight className="h-4 w-4" />
      ) : action.includes('deleted') ? (
        <Trash2 className="h-4 w-4" />
      ) : (
        <Edit className="h-4 w-4" />
      );
    }
    if (action === 'login') return <LogIn className="h-4 w-4" />;
    if (action === 'logout') return <LogOut className="h-4 w-4" />;
    return <Package className="h-4 w-4" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">سجل العمليات</h1>
          <p className="text-slate-500">تتبع جميع العمليات في النظام</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} className="gap-2">
            <Download className="h-4 w-4" />
            تصدير
          </Button>
          <Button variant="destructive" onClick={handleClearLogs} className="gap-2">
            <Trash2 className="h-4 w-4" />
            مسح السجل
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <Input
                placeholder="البحث بالمستخدم أو التفاصيل..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>
            <Select value={actionFilter} onValueChange={(v) => setActionFilter(v as AuditAction | 'all')}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {actionFilters.map((filter) => (
                  <SelectItem key={filter.value} value={filter.value}>
                    {filter.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-slate-600" />
            سجل العمليات
            <span className="text-sm font-normal text-slate-500">
              ({filteredLogs.length} سجل)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList className="h-12 w-12 mx-auto mb-3 text-slate-300" />
              <p className="text-slate-500">لا توجد سجلات</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الوقت</TableHead>
                    <TableHead>المستخدم</TableHead>
                    <TableHead>العملية</TableHead>
                    <TableHead>النوع</TableHead>
                    <TableHead>التفاصيل</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => {
                    const style = getActionStyle(log.action);
                    return (
                      <TableRow key={log.id}>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="text-sm">{formatDateTime(log.timestamp)}</span>
                            <span className="text-xs text-slate-500">
                              {formatDistanceToNow(log.timestamp)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                              <User className="h-4 w-4 text-slate-600" />
                            </div>
                            <span className="font-medium">{log.userName}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${style.bgColor} ${style.color}`}
                          >
                            {getActionIcon(log.action)}
                            {getActionLabel(log.action)}
                          </span>
                        </TableCell>
                        <TableCell>
                          {log.entityType === 'entry' && (
                            <span className="inline-flex items-center gap-1 text-emerald-600">
                              <ArrowDownLeft className="h-4 w-4" />
                              إدخال
                            </span>
                          )}
                          {log.entityType === 'exit' && (
                            <span className="inline-flex items-center gap-1 text-amber-600">
                              <ArrowUpRight className="h-4 w-4" />
                              إخراج
                            </span>
                          )}
                          {log.entityType === 'user' && (
                            <span className="inline-flex items-center gap-1 text-blue-600">
                              <User className="h-4 w-4" />
                              مستخدم
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-md truncate">{log.details}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
