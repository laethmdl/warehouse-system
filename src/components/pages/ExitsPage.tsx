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
} from '@/components/ui/table';
import {
  PackageOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  Printer,
  Save,
  X,
} from 'lucide-react';
import { WarehouseExit, RECIPIENTS } from '@/types';
import {
  getExits,
  saveExit,
  updateExit,
  deleteExit,
  searchExits,
  getUniqueMaterials,
  validateExitQuantity,
  getAvailableStock,
} from '@/lib/data-store';
import { printExits } from '@/lib/print-utils';
import { activityLogService } from '@/lib/activity-log';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export default function ExitsPage() {
  const { hasPermission } = useAuth();
  const [exits, setExits] = useState<WarehouseExit[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uniqueMaterials, setUniqueMaterials] = useState<string[]>([]);
  const [availableStock, setAvailableStock] = useState<number>(0);
  const [stockError, setStockError] = useState<string>('');
  const [formData, setFormData] = useState({
    documentNumber: '',
    date: new Date().toISOString().split('T')[0],
    recipient: '',
    recipientName: '',
    materialName: '',
    quantity: '',
    unit: '',
    notes: '',
  });

  useEffect(() => {
    loadExits();
    setUniqueMaterials(getUniqueMaterials());
  }, []);

  useEffect(() => {
    if (searchQuery) {
      setExits(searchExits(searchQuery));
    } else {
      loadExits();
    }
  }, [searchQuery]);

  const loadExits = () => {
    setExits(getExits());
  };

  const resetForm = () => {
    setFormData({
      documentNumber: '',
      date: new Date().toISOString().split('T')[0],
      recipient: '',
      recipientName: '',
      materialName: '',
      quantity: '',
      unit: '',
      notes: '',
    });
    setIsEditing(false);
    setEditingId(null);
    setAvailableStock(0);
    setStockError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.documentNumber || !formData.recipient || !formData.materialName || !formData.quantity || !formData.unit) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء جميع الحقول المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    // Validate stock availability
    const quantity = Number(formData.quantity);
    const validation = validateExitQuantity(
      formData.materialName,
      quantity,
      isEditing ? editingId || undefined : undefined
    );

    if (!validation.valid) {
      toast({
        title: 'خطأ في الكمية',
        description: `الكمية المطلوبة (${quantity}) تتجاوز الرصيد المتاح (${validation.available})`,
        variant: 'destructive',
      });
      setStockError(`الرصيد المتاح: ${validation.available} - الكمية المطلوبة: ${quantity}`);
      return;
    }

    const recipientKey = formData.recipient as keyof typeof RECIPIENTS;
    const exitData = {
      documentNumber: formData.documentNumber,
      date: formData.date,
      recipient: recipientKey,
      recipientName: formData.recipientName,
      materialName: formData.materialName,
      quantity: quantity,
      unit: formData.unit,
      notes: formData.notes,
      createdBy: 'current_user',
    };

    if (isEditing && editingId) {
      updateExit(editingId, exitData);
      activityLogService.log('update', 'إخراج مخزني', exitData.documentNumber, `تعديل إخراج: ${exitData.materialName} - الكمية: ${exitData.quantity} ${exitData.unit}`);
      toast({
        title: 'تم التحديث',
        description: 'تم تحديث المستند بنجاح',
        variant: 'success',
      });
    } else {
      saveExit(exitData);
      activityLogService.log('create', 'إخراج مخزني', exitData.documentNumber, `إنشاء إخراج: ${exitData.materialName} - الكمية: ${exitData.quantity} ${exitData.unit}`);
      toast({
        title: 'تم الحفظ',
        description: 'تم حفظ المستند بنجاح',
        variant: 'success',
      });
    }

    resetForm();
    setIsFormOpen(false);
    setStockError('');
    loadExits();
    setUniqueMaterials(getUniqueMaterials());
  };

  const handleEdit = (exit: WarehouseExit) => {
    setFormData({
      documentNumber: exit.documentNumber,
      date: exit.date,
      recipient: exit.recipient,
      recipientName: exit.recipientName || '',
      materialName: exit.materialName,
      quantity: exit.quantity.toString(),
      unit: exit.unit,
      notes: exit.notes,
    });
    setIsEditing(true);
    setEditingId(exit.id);
    setStockError('');
    // Calculate available stock excluding current exit
    const stock = getAvailableStock(exit.materialName, exit.id);
    setAvailableStock(stock);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    const exit = exits.find(e => e.id === id);
    if (confirm('هل أنت متأكد من حذف هذا المستند؟')) {
      deleteExit(id);
      activityLogService.log('delete', 'إخراج مخزني', id, `حذف إخراج: ${exit?.materialName} - رقم المستند: ${exit?.documentNumber}`);
      toast({
        title: 'تم الحذف',
        description: 'تم حذف المستند بنجاح',
        variant: 'success',
      });
    }
  };

  const handlePrint = () => {
    printExits(exits);
    activityLogService.log('print', 'إخراج مخزني', 'all', `طباعة تقرير الإخراجات - عدد الإخراجات: ${exits.length}`);
  };

  const canEdit = hasPermission('edit_documents');
  const canDelete = hasPermission('delete_documents');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">الإخراج المخزني</h1>
          <p className="text-slate-500">تسجيل وإدارة مستندات إخراج المواد</p>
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
            onClick={() => {
              resetForm();
              setIsFormOpen(true);
            }}
            className="gap-2 bg-amber-600 hover:bg-amber-700"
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

      {/* Exits Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackageOpen className="h-5 w-5 text-amber-600" />
            قائمة مستندات الإخراج
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>رقم المستند</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الجهة المستلمة</TableHead>
                  <TableHead>اسم المستلم</TableHead>
                  <TableHead>المادة</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>الوحدة</TableHead>
                  <TableHead>الملاحظات</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                      لا توجد مستندات مسجلة
                    </TableCell>
                  </TableRow>
                ) : (
                  exits.map((exit) => (
                    <TableRow key={exit.id}>
                      <TableCell className="font-medium">{exit.documentNumber}</TableCell>
                      <TableCell>{formatDate(exit.date)}</TableCell>
                      <TableCell>{RECIPIENTS[exit.recipient as keyof typeof RECIPIENTS] || exit.recipient}</TableCell>
                      <TableCell>{exit.recipientName}</TableCell>
                      <TableCell>{exit.materialName}</TableCell>
                      <TableCell>{exit.quantity}</TableCell>
                      <TableCell>{exit.unit}</TableCell>
                      <TableCell className="max-w-xs truncate">{exit.notes}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {canEdit && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(exit)}
                              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(exit.id)}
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
              {isEditing ? 'تعديل مستند إخراج' : 'مستند إخراج جديد'}
            </DialogTitle>
            <DialogDescription>
              أدخل بيانات مستند الإخراج المخزني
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
              <Label htmlFor="recipient">الجهة المستلمة *</Label>
              <Select
                value={formData.recipient}
                onValueChange={(value) => setFormData({ ...formData, recipient: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر الجهة المستلمة" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(RECIPIENTS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="recipientName">اسم المستلم *</Label>
              <Input
                id="recipientName"
                value={formData.recipientName}
                onChange={(e) => setFormData({ ...formData, recipientName: e.target.value })}
                placeholder="أدخل اسم المستلم"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="materialName">اسم المادة *</Label>
              <div className="flex gap-2">
                <Input
                  id="materialName"
                  list="materials"
                  value={formData.materialName}
                  onChange={(e) => {
                    const materialName = e.target.value;
                    setFormData({ ...formData, materialName });
                    // Update available stock when material changes
                    if (materialName) {
                      const stock = getAvailableStock(materialName, isEditing ? editingId || undefined : undefined);
                      setAvailableStock(stock);
                      setStockError('');
                    } else {
                      setAvailableStock(0);
                    }
                  }}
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
              {formData.materialName && (
                <p className={`text-sm ${availableStock > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  الرصيد المتاح: {availableStock.toLocaleString()} {formData.unit || 'وحدة'}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">الكمية *</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  max={availableStock > 0 ? availableStock : undefined}
                  value={formData.quantity}
                  onChange={(e) => {
                    const qty = Number(e.target.value);
                    setFormData({ ...formData, quantity: e.target.value });
                    // Real-time validation
                    if (formData.materialName && qty > availableStock) {
                      setStockError(`الكمية (${qty}) تتجاوز الرصيد المتاح (${availableStock})`);
                    } else {
                      setStockError('');
                    }
                  }}
                  className={stockError ? 'border-red-500 focus-visible:ring-red-500' : ''}
                  required
                />
                {stockError && (
                  <p className="text-sm text-red-500 flex items-center gap-1">
                    <span>⚠️</span> {stockError}
                  </p>
                )}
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
              <Button type="submit" className="gap-2 bg-amber-600 hover:bg-amber-700">
                <Save className="h-4 w-4" />
                {isEditing ? 'تحديث' : 'حفظ'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
