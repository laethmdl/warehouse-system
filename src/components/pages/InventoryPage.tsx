'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  PackageSearch, 
  Save, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp,
  TrendingDown,
  Search,
  Printer,
  Download
} from 'lucide-react';
import { getEntries, getExits, STORAGE_KEYS } from '@/lib/data-store';
import { formatDate } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { exportInventoryToCSV } from '@/lib/csv-export';
import { printInventory } from '@/lib/print-utils';
import { activityLogService } from '@/lib/activity-log';

interface InventoryItem {
  materialName: string;
  unit: string;
  systemQuantity: number;
  actualQuantity: number;
  difference: number;
  status: 'balanced' | 'surplus' | 'deficit';
  countedBy?: string;
  countedAt?: string;
}

export default function InventoryPage() {
  const [inventoryData, setInventoryData] = useState<InventoryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [actualQuantity, setActualQuantity] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Load inventory data
  useEffect(() => {
    loadInventoryData();
  }, []);

  const loadInventoryData = () => {
    setIsLoading(true);
    try {
      const entries = getEntries();
      const exits = getExits();
      
      // Calculate current inventory
      const materialMap = new Map<string, InventoryItem>();
      
      // Process entries
      entries.forEach(entry => {
        const key = entry.materialName;
        if (materialMap.has(key)) {
          const item = materialMap.get(key)!;
          item.systemQuantity += entry.quantity;
        } else {
          materialMap.set(key, {
            materialName: entry.materialName,
            unit: entry.unit,
            systemQuantity: entry.quantity,
            actualQuantity: 0,
            difference: 0,
            status: 'deficit'
          });
        }
      });
      
      // Process exits
      exits.forEach(exit => {
        const key = exit.materialName;
        if (materialMap.has(key)) {
          const item = materialMap.get(key)!;
          item.systemQuantity -= exit.quantity;
        }
      });
      
      // Load saved inventory counts from localStorage
      const savedInventory = localStorage.getItem(STORAGE_KEYS.INVENTORY);
      if (savedInventory) {
        const savedData = JSON.parse(savedInventory);
        savedData.forEach((savedItem: InventoryItem) => {
          if (materialMap.has(savedItem.materialName)) {
            const item = materialMap.get(savedItem.materialName)!;
            item.actualQuantity = savedItem.actualQuantity;
            item.difference = item.actualQuantity - item.systemQuantity;
            item.status = item.difference === 0 ? 'balanced' : item.difference > 0 ? 'surplus' : 'deficit';
            item.countedBy = savedItem.countedBy;
            item.countedAt = savedItem.countedAt;
          }
        });
      }
      
      setInventoryData(Array.from(materialMap.values()));
    } catch (error) {
      console.error('Error loading inventory:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء تحميل بيانات الجرد',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCountItem = (item: InventoryItem) => {
    setSelectedItem(item);
    setActualQuantity(item.actualQuantity > 0 ? item.actualQuantity.toString() : '');
    setIsDialogOpen(true);
    activityLogService.log('update', 'جرد المخزن', item.materialName, `بدء جرد المادة: ${item.materialName}`);
  };

  const saveInventoryCount = () => {
    if (!selectedItem || !actualQuantity) return;
    
    const actual = parseInt(actualQuantity);
    const difference = actual - selectedItem.systemQuantity;
    const status: InventoryItem['status'] = difference === 0 ? 'balanced' : difference > 0 ? 'surplus' : 'deficit';
    
    const updatedItem: InventoryItem = {
      ...selectedItem,
      actualQuantity: actual,
      difference,
      status,
      countedBy: 'المستخدم الحالي',
      countedAt: new Date().toISOString()
    };
    
    // Update state
    setInventoryData(prev => prev.map(item => 
      item.materialName === selectedItem.materialName ? updatedItem : item
    ));
    
    // Save to localStorage
    const updatedInventory = inventoryData.map(item => 
      item.materialName === selectedItem.materialName ? updatedItem : item
    );
    
    setInventoryData(updatedInventory);
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(updatedInventory));
    
    activityLogService.log('update', 'جرد المخزن', selectedItem.materialName, `تحديث جرد: ${selectedItem.materialName} - الكمية الفعلية: ${actual} - الفرق: ${difference}`);
    
    toast({
      title: 'تم الحفظ',
      description: 'تم تحديث كمية الجرد بنجاح',
      variant: 'success',
    });
    
    setIsDialogOpen(false);
    setSelectedItem(null);
    setActualQuantity('');
  };

  const handlePrint = () => {
    printInventory(inventoryData);
    activityLogService.log('print', 'جرد المخزن', 'all', `طباعة تقرير الجرد - عدد المواد: ${inventoryData.length}`);
  };

  const handleExport = () => {
    exportInventoryToCSV(inventoryData, `جرد_المخزن_${formatDate(new Date().toISOString())}.csv`);
    activityLogService.log('export', 'جرد المخزن', 'all', `تصدير الجرد إلى CSV - عدد المواد: ${inventoryData.length}`);
    toast({
      title: 'تم التصدير',
      description: 'تم تصدير بيانات الجرد بنجاح',
      variant: 'success',
    });
  };

  const handleReset = () => {
    if (confirm('هل أنت متأكد من رغبتك في مسح جميع بيانات الجرد؟')) {
      localStorage.removeItem(STORAGE_KEYS.INVENTORY);
      activityLogService.log('delete', 'جرد المخزن', 'all', 'مسح جميع بيانات الجرد');
      loadInventoryData();
      toast({
        title: 'تم إعادة التعيين',
        description: 'تم مسح بيانات الجرد وإعادة تحميلها من البيانات الأصلية',
        variant: 'success',
      });
    }
  };

  const filteredData = inventoryData.filter(item => 
    item.materialName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: inventoryData.length,
    balanced: inventoryData.filter(i => i.status === 'balanced').length,
    surplus: inventoryData.filter(i => i.status === 'surplus').length,
    deficit: inventoryData.filter(i => i.status === 'deficit').length,
    counted: inventoryData.filter(i => i.actualQuantity > 0).length
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">جاري تحميل بيانات الجرد...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">جرد المخزن</h1>
          <p className="text-slate-500">جرد فعلي للمواد والتسوية مع الرصيد النظامي</p>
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
          <Button
            variant="outline"
            onClick={handleReset}
            className="gap-2 text-red-600 hover:text-red-700"
          >
            <RotateCcw className="h-4 w-4" />
            إعادة تعيين
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-900">{stats.total}</div>
            <div className="text-sm text-blue-700">إجمالي المواد</div>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-900">{stats.balanced}</div>
            <div className="text-sm text-green-700">متزن</div>
          </CardContent>
        </Card>
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-yellow-900">{stats.surplus}</div>
            <div className="text-sm text-yellow-700">زيادة</div>
          </CardContent>
        </Card>
        <Card className="bg-red-50 border-red-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-red-900">{stats.deficit}</div>
            <div className="text-sm text-red-700">عجز</div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="البحث في المواد..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pr-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PackageSearch className="h-5 w-5" />
            قائمة مواد الجرد
          </CardTitle>
          <CardDescription>
            تم جرد {stats.counted} من {stats.total} مادة
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>المادة</TableHead>
                  <TableHead>الوحدة</TableHead>
                  <TableHead className="text-center">الرصيد النظامي</TableHead>
                  <TableHead className="text-center">الرصيد الفعلي</TableHead>
                  <TableHead className="text-center">الفرق</TableHead>
                  <TableHead className="text-center">الحالة</TableHead>
                  <TableHead className="text-center">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      لا توجد مواد مطابقة للبحث
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((item) => (
                    <TableRow key={item.materialName}>
                      <TableCell className="font-medium">{item.materialName}</TableCell>
                      <TableCell>{item.unit}</TableCell>
                      <TableCell className="text-center">{item.systemQuantity}</TableCell>
                      <TableCell className="text-center">
                        {item.actualQuantity > 0 ? item.actualQuantity : '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        {item.actualQuantity > 0 ? (
                          <span className={item.difference === 0 ? 'text-green-600' : item.difference > 0 ? 'text-yellow-600' : 'text-red-600'}>
                            {item.difference > 0 ? '+' : ''}{item.difference}
                          </span>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        {item.actualQuantity > 0 ? (
                          <Badge className={
                            item.status === 'balanced' ? 'bg-green-100 text-green-800' :
                            item.status === 'surplus' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }>
                            {item.status === 'balanced' ? 'متزن' :
                             item.status === 'surplus' ? 'زيادة' : 'عجز'}
                          </Badge>
                        ) : (
                          <Badge variant="outline">لم يتم الجرد</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCountItem(item)}
                          className="gap-1"
                        >
                          <Save className="h-3 w-3" />
                          {item.actualQuantity > 0 ? 'تعديل' : 'جرد'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Count Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>جرد المادة: {selectedItem?.materialName}</DialogTitle>
            <DialogDescription>
              الرصيد النظامي: {selectedItem?.systemQuantity} {selectedItem?.unit}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="actual-quantity">الرصيد الفعلي</Label>
              <Input
                id="actual-quantity"
                type="number"
                value={actualQuantity}
                onChange={(e) => setActualQuantity(e.target.value)}
                placeholder="أدخل الرصيد الفعلي"
              />
            </div>
            {actualQuantity && selectedItem && (
              <div className="p-3 rounded-lg bg-gray-50">
                <p className="text-sm">
                  <strong>الفرق المتوقع:</strong>{' '}
                  <span className={parseInt(actualQuantity) - selectedItem.systemQuantity === 0 ? 'text-green-600' : parseInt(actualQuantity) - selectedItem.systemQuantity > 0 ? 'text-yellow-600' : 'text-red-600'}>
                    {parseInt(actualQuantity) - selectedItem.systemQuantity > 0 ? '+' : ''}
                    {parseInt(actualQuantity) - selectedItem.systemQuantity}
                  </span>
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={saveInventoryCount} disabled={!actualQuantity}>
              <Save className="h-4 w-4 ml-2" />
              حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
