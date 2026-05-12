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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from '@/components/ui/table';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  Printer,
  Save,
  X,
  Upload,
  FileSpreadsheet,
  Copy,
  Trash,
  RotateCcw,
  Download,
} from 'lucide-react';
import { WarehouseEntry, SUPPLIERS } from '@/types';
import { activityLogService } from '@/lib/activity-log';

interface BulkEntryItem {
  id: string;
  materialName: string;
  quantity: string;
  unit: string;
  notes: string;
}

const UNITS = ['قطعة', 'علبة', 'كرتونة', 'لتر', 'كيلو', 'متر', 'درزن', 'حزمة'];

import {
  getEntries,
  saveEntry,
  updateEntry,
  deleteEntry,
  searchEntries,
  getUniqueMaterials,
} from '@/lib/data-store';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { exportEntriesToCSV } from '@/lib/csv-export';
import { printEntries } from '@/lib/print-utils';

export default function EntriesPage() {
  const { hasPermission } = useAuth();
  const [entries, setEntries] = useState<WarehouseEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uniqueMaterials, setUniqueMaterials] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    documentNumber: '',
    date: new Date().toISOString().split('T')[0],
    supplier: '',
    materialName: '',
    quantity: '',
    unit: '',
    notes: '',
  });

  // Bulk entry state
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [bulkEntries, setBulkEntries] = useState<BulkEntryItem[]>([
    { id: '1', materialName: '', quantity: '', unit: 'قطعة', notes: '' },
  ]);
  const [bulkDocNumber, setBulkDocNumber] = useState('');
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().split('T')[0]);
  const [bulkSupplier, setBulkSupplier] = useState('');

  useEffect(() => {
    loadEntries();
    setUniqueMaterials(getUniqueMaterials());
    checkAndLoadTemplate();
  }, []);

  const checkAndLoadTemplate = () => {
    const templateEntries = window.localStorage.getItem('template_entries');
    if (templateEntries) {
      const entries = JSON.parse(templateEntries);
      if (entries.length > 0) {
        // Load the first entry into the form
        const firstEntry = entries[0];
        setFormData({
          documentNumber: firstEntry.documentNumber,
          date: firstEntry.date,
          supplier: firstEntry.supplier,
          materialName: firstEntry.materialName,
          quantity: firstEntry.quantity.toString(),
          unit: firstEntry.unit,
          notes: firstEntry.notes,
        });
        setIsFormOpen(true);
        
        // Store remaining entries for bulk mode
        if (entries.length > 1) {
          const remainingEntries = entries.slice(1).map((entry: any, index: number) => ({
            id: (index + 2).toString(),
            materialName: entry.materialName,
            quantity: entry.quantity.toString(),
            unit: entry.unit,
            notes: entry.notes,
          }));
          setBulkEntries([
            { id: '1', materialName: firstEntry.materialName, quantity: firstEntry.quantity.toString(), unit: firstEntry.unit, notes: firstEntry.notes },
            ...remainingEntries
          ]);
          setBulkDocNumber(firstEntry.documentNumber.split('-')[0]);
          setBulkDate(firstEntry.date);
          setBulkSupplier(firstEntry.supplier);
        }
        
        // Clear template data after loading
        window.localStorage.removeItem('template_entries');
        
        toast({
          title: 'تم تحميل القالب',
          description: `تم تحميل ${entries.length} مواد من القالب`,
          variant: 'success',
        });
      }
    }
  };

  useEffect(() => {
    if (searchQuery) {
      setEntries(searchEntries(searchQuery));
    } else {
      loadEntries();
    }
  }, [searchQuery]);

  const loadEntries = () => {
    setEntries(getEntries());
  };

  const resetForm = () => {
    setFormData({
      documentNumber: '',
      date: new Date().toISOString().split('T')[0],
      supplier: '',
      materialName: '',
      quantity: '',
      unit: '',
      notes: '',
    });
    setIsEditing(false);
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.documentNumber || !formData.supplier || !formData.materialName || !formData.quantity || !formData.unit) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء جميع الحقول المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    const supplierKey = formData.supplier as keyof typeof SUPPLIERS;
    const entryData = {
      documentNumber: formData.documentNumber,
      date: formData.date,
      supplier: supplierKey,
      supplierName: SUPPLIERS[supplierKey] || formData.supplier,
      materialName: formData.materialName,
      quantity: Number(formData.quantity),
      unit: formData.unit,
      notes: formData.notes,
      createdBy: 'current_user',
    };

    if (isEditing && editingId) {
      updateEntry(editingId, entryData);
      activityLogService.log('update', 'إدخال مخزني', entryData.documentNumber, `تعديل إدخال: ${entryData.materialName} - الكمية: ${entryData.quantity} ${entryData.unit}`);
      toast({
        title: 'تم التحديث',
        description: 'تم تحديث المستند بنجاح',
        variant: 'success',
      });
    } else {
      saveEntry(entryData);
      activityLogService.log('create', 'إدخال مخزني', entryData.documentNumber, `إنشاء إدخال: ${entryData.materialName} - الكمية: ${entryData.quantity} ${entryData.unit}`);
      toast({
        title: 'تم الحفظ',
        description: 'تم حفظ المستند بنجاح',
        variant: 'success',
      });
    }

    resetForm();
    setIsFormOpen(false);
    loadEntries();
    setUniqueMaterials(getUniqueMaterials());
  };

  const handleEdit = (entry: WarehouseEntry) => {
    setFormData({
      documentNumber: entry.documentNumber,
      date: entry.date,
      supplier: entry.supplier,
      materialName: entry.materialName,
      quantity: entry.quantity.toString(),
      unit: entry.unit,
      notes: entry.notes,
    });
    setIsEditing(true);
    setEditingId(entry.id);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    const entry = entries.find(e => e.id === id);
    if (confirm('هل أنت متأكد من حذف هذا المستند؟')) {
      deleteEntry(id);
      activityLogService.log('delete', 'إدخال مخزني', id, `حذف إدخال: ${entry?.materialName} - رقم المستند: ${entry?.documentNumber}`);
      toast({
        title: 'تم الحذف',
        description: 'تم حذف المستند بنجاح',
        variant: 'success',
      });
    }
  };

  const handlePrint = () => {
    printEntries(entries);
    activityLogService.log('print', 'إدخال مخزني', 'all', `طباعة تقرير الإدخالات - عدد الإدخالات: ${entries.length}`);
  };

  const handleExport = () => {
    exportEntriesToCSV(entries, `الإدخالات_${new Date().toISOString().split('T')[0]}.csv`);
    activityLogService.log('export', 'إدخال مخزني', 'all', `تصدير الإدخالات إلى CSV - عدد الإدخالات: ${entries.length}`);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);

        if (!data.entries || !Array.isArray(data.entries)) {
          throw new Error('ملف غير صالح');
        }

        // Get current entries
        const currentEntries = getEntries();
        
        // Filter out entries that already exist (by document number)
        const existingDocNumbers = new Set(currentEntries.map(e => e.documentNumber));
        const newEntries = data.entries.filter((entry: any) => !existingDocNumbers.has(entry.documentNumber));
        
        if (newEntries.length === 0) {
          toast({
            title: 'لا يوجد جديد',
            description: 'جميع المستندات موجودة مسبقاً',
            variant: 'default',
          });
          return;
        }

        // Add new entries
        newEntries.forEach((entry: any) => {
          const entryData = {
            documentNumber: entry.documentNumber,
            date: entry.date,
            supplier: entry.supplier,
            supplierName: entry.supplierName || entry.supplier,
            materialName: entry.materialName,
            quantity: entry.quantity,
            unit: entry.unit,
            notes: entry.notes || '',
            createdBy: entry.createdBy || 'imported',
          };
          saveEntry(entryData);
        });

        toast({
          title: 'تم الاستيراد',
          description: `تم إضافة ${newEntries.length} مستند جديد بنجاح`,
          variant: 'success',
        });

        loadEntries();
        setUniqueMaterials(getUniqueMaterials());
      } catch (error) {
        toast({
          title: 'خطأ',
          description: 'ملف غير صالح أو تالف',
          variant: 'destructive',
        });
      }
    };

    reader.readAsText(file);
    event.target.value = ''; // Reset input
  };

  // Bulk entry handlers
  const addBulkEntry = () => {
    const newId = (bulkEntries.length + 1).toString();
    setBulkEntries([...bulkEntries, { id: newId, materialName: '', quantity: '', unit: 'قطعة', notes: '' }]);
  };

  const removeBulkEntry = (id: string) => {
    if (bulkEntries.length > 1) {
      setBulkEntries(bulkEntries.filter(entry => entry.id !== id));
    }
  };

  const updateBulkEntry = (id: string, field: keyof BulkEntryItem, value: string) => {
    setBulkEntries(bulkEntries.map(entry => 
      entry.id === id ? { ...entry, [field]: value } : entry
    ));
  };

  const handleBulkSubmit = () => {
    if (!bulkDocNumber || !bulkSupplier) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال رقم المستند والجهة المجهزة',
        variant: 'destructive',
      });
      return;
    }

    const validEntries = bulkEntries.filter(entry => entry.materialName && entry.quantity);
    
    if (validEntries.length === 0) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال بيانات المواد',
        variant: 'destructive',
      });
      return;
    }

    validEntries.forEach((entry, index) => {
      const entryData = {
        documentNumber: `${bulkDocNumber}-${index + 1}`,
        date: bulkDate,
        supplier: bulkSupplier as 'national_office' | 'donations' | 'purchases',
        supplierName: SUPPLIERS[bulkSupplier as keyof typeof SUPPLIERS] || bulkSupplier,
        materialName: entry.materialName,
        quantity: parseInt(entry.quantity) || 0,
        unit: entry.unit,
        notes: entry.notes,
        createdBy: 'current-user',
      };
      saveEntry(entryData);
    });

    toast({
      title: 'تم بنجاح',
      description: `تم إضافة ${validEntries.length} مواد إلى المستند ${bulkDocNumber}`,
      variant: 'success',
    });

    setIsBulkMode(false);
    setBulkEntries([{ id: '1', materialName: '', quantity: '', unit: 'قطعة', notes: '' }]);
    setBulkDocNumber('');
    setBulkSupplier('');
    loadEntries();
    setUniqueMaterials(getUniqueMaterials());
  };

  const resetBulkForm = () => {
    setBulkEntries([{ id: '1', materialName: '', quantity: '', unit: 'قطعة', notes: '' }]);
    setBulkDocNumber('');
    setBulkSupplier('');
    setBulkDate(new Date().toISOString().split('T')[0]);
  };

  const canEdit = hasPermission('edit_documents');
  const canDelete = hasPermission('delete_documents');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">الإدخال المخزني</h1>
          <p className="text-slate-500">تسجيل وإدارة مستندات إدخال المواد</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <input
            type="file"
            id="import-entries"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
          <label htmlFor="import-entries" className="cursor-pointer">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors">
              <Upload className="h-4 w-4" />
              استيراد
            </span>
          </label>
          <Button
            variant="outline"
            onClick={() => setIsBulkMode(true)}
            className="gap-2 bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            إدخال متعدد
          </Button>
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
            تصدير Excel
          </Button>
          <Button
            onClick={() => {
              resetForm();
              setIsFormOpen(true);
            }}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            مستند جديد
          </Button>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input
              placeholder="البحث برقم المستند..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Entries Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-emerald-600" />
            قائمة مستندات الإدخال
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>رقم المستند</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الجهة المجهزة</TableHead>
                  <TableHead>المادة</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>الوحدة</TableHead>
                  <TableHead>الملاحظات</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                      لا توجد مستندات مسجلة
                    </TableCell>
                  </TableRow>
                ) : (
                  entries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="font-medium">{entry.documentNumber}</TableCell>
                      <TableCell>{formatDate(entry.date)}</TableCell>
                      <TableCell>{entry.supplierName}</TableCell>
                      <TableCell>{entry.materialName}</TableCell>
                      <TableCell>{entry.quantity}</TableCell>
                      <TableCell>{entry.unit}</TableCell>
                      <TableCell className="max-w-xs truncate">{entry.notes}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {canEdit && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(entry)}
                              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(entry.id)}
                              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {isEditing ? 'تعديل مستند إدخال' : 'مستند إدخال جديد'}
            </DialogTitle>
            <DialogDescription>
              أدخل بيانات مستند الإدخال المخزني
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="documentNumber">رقم المستند *</Label>
                <Input
                  id="documentNumber"
                  value={formData.documentNumber}
                  onChange={(e) => setFormData({ ...formData, documentNumber: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">تاريخ المستند *</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier">الجهة المجهزة *</Label>
              <Select
                value={formData.supplier}
                onValueChange={(value) => setFormData({ ...formData, supplier: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر الجهة المجهزة" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SUPPLIERS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="materialName">اسم المادة *</Label>
              <div className="flex gap-2">
                <Input
                  id="materialName"
                  list="materials"
                  value={formData.materialName}
                  onChange={(e) => setFormData({ ...formData, materialName: e.target.value })}
                  placeholder="أدخل اسم المادة أو اختر من القائمة"
                  className="flex-1"
                  required
                />
                <datalist id="materials">
                  {uniqueMaterials.map((material) => (
                    <option key={material} value={material} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">الكمية *</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">الوحدة *</Label>
                <Input
                  id="unit"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="مثال: قطعة، كيلو، لتر"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">الملاحظات</Label>
              <Input
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
                className="gap-2"
              >
                <X className="h-4 w-4" />
                إلغاء
              </Button>
              <Button type="submit" className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                <Save className="h-4 w-4" />
                {isEditing ? 'تحديث' : 'حفظ'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Entry Modal */}
      <Dialog open={isBulkMode} onOpenChange={setIsBulkMode}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              إدخال متعدد (قالب جدول)
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Document Info */}
            <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-lg">
              <div>
                <Label htmlFor="bulk-doc-number">رقم المستند</Label>
                <Input
                  id="bulk-doc-number"
                  value={bulkDocNumber}
                  onChange={(e) => setBulkDocNumber(e.target.value)}
                  placeholder="مثال: ENT-001"
                />
              </div>
              <div>
                <Label htmlFor="bulk-date">التاريخ</Label>
                <Input
                  id="bulk-date"
                  type="date"
                  value={bulkDate}
                  onChange={(e) => setBulkDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="bulk-supplier">الجهة المجهزة</Label>
                <Select value={bulkSupplier} onValueChange={setBulkSupplier}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الجهة" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SUPPLIERS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Bulk Entry Table */}
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-100">
                  <TableRow>
                    <TableHead className="w-16 text-center">#</TableHead>
                    <TableHead>اسم المادة</TableHead>
                    <TableHead className="w-32">الكمية</TableHead>
                    <TableHead className="w-32">الوحدة</TableHead>
                    <TableHead>ملاحظات</TableHead>
                    <TableHead className="w-16">حذف</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bulkEntries.map((entry, index) => (
                    <TableRow key={entry.id}>
                      <TableCell className="text-center font-medium">{index + 1}</TableCell>
                      <TableCell>
                        <Select
                          value={entry.materialName}
                          onValueChange={(value) => updateBulkEntry(entry.id, 'materialName', value)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="اختر المادة" />
                          </SelectTrigger>
                          <SelectContent>
                            {uniqueMaterials.map((material) => (
                              <SelectItem key={material} value={material}>
                                {material}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="1"
                          value={entry.quantity}
                          onChange={(e) => updateBulkEntry(entry.id, 'quantity', e.target.value)}
                          placeholder="0"
                          className="w-full"
                        />
                      </TableCell>
                      <TableCell>
                        <Select
                          value={entry.unit}
                          onValueChange={(value) => updateBulkEntry(entry.id, 'unit', value)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {UNITS.map((unit) => (
                              <SelectItem key={unit} value={unit}>
                                {unit}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Input
                          value={entry.notes}
                          onChange={(e) => updateBulkEntry(entry.id, 'notes', e.target.value)}
                          placeholder="ملاحظات..."
                          className="w-full"
                        />
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeBulkEntry(entry.id)}
                          disabled={bulkEntries.length === 1}
                          className="h-8 w-8 p-0"
                        >
                          <Trash className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">
                      <Button
                        variant="outline"
                        onClick={addBulkEntry}
                        className="gap-2"
                      >
                        <Plus className="h-4 w-4" />
                        إضافة مادة جديدة
                      </Button>
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>

            {/* Summary */}
            <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
              <div className="text-sm text-blue-700">
                <span className="font-bold">{bulkEntries.filter(e => e.materialName && e.quantity).length}</span>
                {' '}مادة جاهزة للحفظ
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={resetBulkForm}
                  className="gap-2"
                >
                  <RotateCcw className="h-4 w-4" />
                  إعادة تعيين
                </Button>
                <Button
                  onClick={handleBulkSubmit}
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                >
                  <Save className="h-4 w-4" />
                  حفظ الكل
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
