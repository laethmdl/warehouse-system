'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  History,
  ArrowDownLeft,
  ArrowUpRight,
  Filter,
  Printer,
  Download,
} from 'lucide-react';
import { Movement, MovementType } from '@/types';
import { getAllMovements } from '@/lib/data-store';
import { formatDate } from '@/lib/utils';
import { printMovements } from '@/lib/print-utils';
import { activityLogService } from '@/lib/activity-log';

export default function MovementsPage() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [filteredMovements, setFilteredMovements] = useState<Movement[]>([]);
  const [typeFilter, setTypeFilter] = useState<MovementType | 'all'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const allMovements = getAllMovements();
    setMovements(allMovements);
    setFilteredMovements(allMovements);
  }, []);

  useEffect(() => {
    let filtered = movements;

    if (typeFilter !== 'all') {
      filtered = filtered.filter((m) => m.type === typeFilter);
    }

    if (startDate) {
      filtered = filtered.filter((m) => new Date(m.date) >= new Date(startDate));
    }

    if (endDate) {
      filtered = filtered.filter((m) => new Date(m.date) <= new Date(endDate));
    }

    setFilteredMovements(filtered);
  }, [typeFilter, startDate, endDate, movements]);

  const handlePrint = () => {
    printMovements(filteredMovements);
    activityLogService.log('print', 'حركات المخزن', 'all', `طباعة تقرير الحركات - عدد الحركات: ${filteredMovements.length}`);
  };

  const handleExport = () => {
    const data = filteredMovements.map((m) => ({
      النوع: m.type === 'entry' ? 'إدخال' : 'إخراج',
      'رقم المستند': m.documentNumber,
      التاريخ: formatDate(m.date),
      الجهة: m.party,
      المادة: m.materialName,
      الكمية: m.quantity,
      الوحدة: m.unit,
      الملاحظات: m.notes,
    }));

    const csv = convertToCSV(data);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `حركات_المخزن_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    activityLogService.log('export', 'حركات المخزن', 'all', `تصدير الحركات إلى CSV - عدد الحركات: ${filteredMovements.length}`);
  };

  const convertToCSV = (data: Record<string, string | number>[]) => {
    if (data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const rows = data.map((row) =>
      headers.map((header) => `"${row[header]}"`).join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">سجل الحركات</h1>
          <p className="text-slate-500">عرض جميع عمليات الإدخال والإخراج</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handlePrint}
            className="gap-2"
          >
            <Printer className="h-4 w-4" />
            طباعة
          </Button>
          <Button
            variant="outline"
            onClick={handleExport}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            تصدير
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" />
            الفلترة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>نوع الحركة</Label>
              <Select
                value={typeFilter}
                onValueChange={(value) => setTypeFilter(value as MovementType | 'all')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="الكل" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="entry">إدخال</SelectItem>
                  <SelectItem value="exit">إخراج</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>من تاريخ</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>إلى تاريخ</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Movements Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-slate-600" />
            قائمة الحركات
            <span className="text-sm font-normal text-slate-500">
              ({filteredMovements.length} حركة)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>النوع</TableHead>
                  <TableHead>رقم المستند</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الجهة</TableHead>
                  <TableHead>المادة</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>الوحدة</TableHead>
                  <TableHead>الملاحظات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMovements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                      لا توجد حركات مسجلة
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMovements.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs ${
                            movement.type === 'entry'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {movement.type === 'entry' ? (
                            <ArrowDownLeft className="h-3 w-3" />
                          ) : (
                            <ArrowUpRight className="h-3 w-3" />
                          )}
                          {movement.type === 'entry' ? 'إدخال' : 'إخراج'}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{movement.documentNumber}</TableCell>
                      <TableCell>{formatDate(movement.date)}</TableCell>
                      <TableCell>{movement.party}</TableCell>
                      <TableCell>{movement.materialName}</TableCell>
                      <TableCell>{movement.quantity}</TableCell>
                      <TableCell>{movement.unit}</TableCell>
                      <TableCell className="max-w-xs truncate">{movement.notes}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
