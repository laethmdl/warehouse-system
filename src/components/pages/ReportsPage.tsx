'use client';

import React, { useState } from 'react';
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
  FileText,
  Printer,
  Download,
  Filter,
  Calendar,
  Building2,
  Package,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { WarehouseEntry, WarehouseExit, SUPPLIERS, RECIPIENTS } from '@/types';
import {
  filterEntriesByDate,
  filterExitsByDate,
  filterEntriesBySupplier,
  filterExitsByRecipient,
  filterEntriesByMaterial,
  filterExitsByMaterial,
  getEntries,
  getExits,
  getUniqueMaterials,
} from '@/lib/data-store';
import { formatDate } from '@/lib/utils';
import { printEntries, printExits } from '@/lib/print-utils';

type ReportType = 'entries' | 'exits' | 'by_party' | 'by_material' | 'by_date';

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>('entries');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedParty, setSelectedParty] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState('');
  const [entries, setEntries] = useState<WarehouseEntry[]>([]);
  const [exits, setExits] = useState<WarehouseExit[]>([]);
  const [showResults, setShowResults] = useState(false);

  const generateReport = () => {
    let reportEntries: WarehouseEntry[] = [];
    let reportExits: WarehouseExit[] = [];

    switch (reportType) {
      case 'entries':
        reportEntries = getEntries();
        if (startDate && endDate) {
          reportEntries = filterEntriesByDate(startDate, endDate);
        }
        break;
      case 'exits':
        reportExits = getExits();
        if (startDate && endDate) {
          reportExits = filterExitsByDate(startDate, endDate);
        }
        break;
      case 'by_party':
        if (selectedParty) {
          if (Object.keys(SUPPLIERS).includes(selectedParty)) {
            reportEntries = filterEntriesBySupplier(selectedParty);
          } else if (Object.keys(RECIPIENTS).includes(selectedParty)) {
            reportExits = filterExitsByRecipient(selectedParty);
          }
        }
        break;
      case 'by_material':
        if (selectedMaterial) {
          reportEntries = filterEntriesByMaterial(selectedMaterial);
          reportExits = filterExitsByMaterial(selectedMaterial);
        }
        break;
      case 'by_date':
        if (startDate && endDate) {
          reportEntries = filterEntriesByDate(startDate, endDate);
          reportExits = filterExitsByDate(startDate, endDate);
        }
        break;
    }

    setEntries(reportEntries);
    setExits(reportExits);
    setShowResults(true);
  };

  const handlePrint = () => {
    if (reportType === 'entries' || reportType === 'by_party' || reportType === 'by_material' || reportType === 'by_date') {
      printEntries(entries);
    } else if (reportType === 'exits') {
      const exits = getExits().filter(exit => 
        entries.some(entry => entry.documentNumber === exit.documentNumber)
      );
      printExits(exits.length > 0 ? exits : getExits());
    }
  };

  const handleExportExcel = () => {
    const data = [
      ...entries.map((e) => ({
        النوع: 'إدخال',
        'رقم المستند': e.documentNumber,
        التاريخ: formatDate(e.date),
        الجهة: e.supplierName,
        المادة: e.materialName,
        الكمية: e.quantity,
        الوحدة: e.unit,
        الملاحظات: e.notes,
      })),
      ...exits.map((e) => ({
        النوع: 'إخراج',
        'رقم المستند': e.documentNumber,
        التاريخ: formatDate(e.date),
        الجهة: e.recipientName,
        المادة: e.materialName,
        الكمية: e.quantity,
        الوحدة: e.unit,
        الملاحظات: e.notes,
      })),
    ];

    const csv = convertToCSV(data);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `تقرير_${reportType}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const convertToCSV = (data: Record<string, string | number>[]) => {
    if (data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const rows = data.map((row) =>
      headers.map((header) => `"${row[header]}"`).join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  };

  const allParties = [
    ...Object.entries(SUPPLIERS).map(([key, label]) => ({ key, label, type: 'supplier' })),
    ...Object.entries(RECIPIENTS).map(([key, label]) => ({ key, label, type: 'recipient' })),
  ];

  const getReportTitle = () => {
    switch (reportType) {
      case 'entries':
        return 'تقرير الإدخال المخزني';
      case 'exits':
        return 'تقرير الإخراج المخزني';
      case 'by_party':
        return `تقرير حسب الجهة: ${allParties.find((p) => p.key === selectedParty)?.label || ''}`;
      case 'by_material':
        return `تقرير حسب المادة: ${selectedMaterial}`;
      case 'by_date':
        return `تقرير حسب التاريخ: من ${startDate} إلى ${endDate}`;
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">التقارير</h1>
        <p className="text-slate-500">توليد وطباعة تقارير المخزن</p>
      </div>

      {/* Report Options */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4" />
            خيارات التقرير
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>نوع التقرير</Label>
              <Select
                value={reportType}
                onValueChange={(value) => {
                  setReportType(value as ReportType);
                  setShowResults(false);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="entries">
                    <span className="flex items-center gap-2">
                      <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                      تقرير الإدخال المخزني
                    </span>
                  </SelectItem>
                  <SelectItem value="exits">
                    <span className="flex items-center gap-2">
                      <ArrowUpRight className="h-4 w-4 text-amber-600" />
                      تقرير الإخراج المخزني
                    </span>
                  </SelectItem>
                  <SelectItem value="by_party">
                    <span className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      تقرير حسب الجهة
                    </span>
                  </SelectItem>
                  <SelectItem value="by_material">
                    <span className="flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      تقرير حسب المادة
                    </span>
                  </SelectItem>
                  <SelectItem value="by_date">
                    <span className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      تقرير حسب التاريخ
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(reportType === 'entries' ||
              reportType === 'exits' ||
              reportType === 'by_date') && (
              <>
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
              </>
            )}

            {reportType === 'by_party' && (
              <div className="space-y-2">
                <Label>الجهة</Label>
                <Select value={selectedParty} onValueChange={setSelectedParty}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الجهة" />
                  </SelectTrigger>
                  <SelectContent>
                    {allParties.map((party) => (
                      <SelectItem key={party.key} value={party.key}>
                        {party.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {reportType === 'by_material' && (
              <div className="space-y-2">
                <Label>المادة</Label>
                <Select value={selectedMaterial} onValueChange={setSelectedMaterial}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر المادة" />
                  </SelectTrigger>
                  <SelectContent>
                    {getUniqueMaterials().map((material) => (
                      <SelectItem key={material} value={material}>
                        {material}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <Button onClick={generateReport} className="gap-2">
              <FileText className="h-4 w-4" />
              توليد التقرير
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Report Results */}
      {showResults && (
        <Card className="print:shadow-none">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-slate-600" />
                {getReportTitle()}
                <span className="text-sm font-normal text-slate-500">
                  ({entries.length + exits.length} سجل)
                </span>
              </CardTitle>
              <div className="flex gap-2 print:hidden">
                <Button variant="outline" onClick={handlePrint} className="gap-2">
                  <Printer className="h-4 w-4" />
                  طباعة
                </Button>
                <Button variant="outline" onClick={handleExportExcel} className="gap-2">
                  <Download className="h-4 w-4" />
                  Excel
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {entries.length === 0 && exits.length === 0 ? (
              <p className="text-slate-500 text-center py-8">لا توجد بيانات للعرض</p>
            ) : (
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
                    {entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs bg-emerald-100 text-emerald-700">
                            <ArrowDownLeft className="h-3 w-3" />
                            إدخال
                          </span>
                        </TableCell>
                        <TableCell className="font-medium">{entry.documentNumber}</TableCell>
                        <TableCell>{formatDate(entry.date)}</TableCell>
                        <TableCell>{entry.supplierName}</TableCell>
                        <TableCell>{entry.materialName}</TableCell>
                        <TableCell>{entry.quantity}</TableCell>
                        <TableCell>{entry.unit}</TableCell>
                        <TableCell className="max-w-xs truncate">{entry.notes}</TableCell>
                      </TableRow>
                    ))}
                    {exits.map((exit) => (
                      <TableRow key={exit.id}>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs bg-amber-100 text-amber-700">
                            <ArrowUpRight className="h-3 w-3" />
                            إخراج
                          </span>
                        </TableCell>
                        <TableCell className="font-medium">{exit.documentNumber}</TableCell>
                        <TableCell>{formatDate(exit.date)}</TableCell>
                        <TableCell>{exit.recipientName}</TableCell>
                        <TableCell>{exit.materialName}</TableCell>
                        <TableCell>{exit.quantity}</TableCell>
                        <TableCell>{exit.unit}</TableCell>
                        <TableCell className="max-w-xs truncate">{exit.notes}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
