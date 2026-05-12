'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { 
  AlertTriangle,
  Trash2,
  Package,
  TrendingDown,
  Calendar,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Save,
  X,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface DamagedItem {
  id: string;
  materialName: string;
  quantity: number;
  unit: string;
  damageType: 'damaged' | 'expired' | 'lost' | 'defective';
  reason: string;
  discoveredDate: string;
  reportedBy: string;
  location: string;
  status: 'pending' | 'approved' | 'disposed' | 'recovered';
  approvedBy?: string;
  approvedDate?: string;
  disposalDate?: string;
  notes: string;
}

interface DamageStats {
  totalItems: number;
  pendingItems: number;
  approvedItems: number;
  disposedItems: number;
  recoveredItems: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
}

export default function DamagedMaterialsPage() {
  const [damagedItems, setDamagedItems] = useState<DamagedItem[]>([]);
  const [warehouseMaterials, setWarehouseMaterials] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DamagedItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<DamagedItem | null>(null);
  const [formData, setFormData] = useState({
    materialName: '',
    quantity: '',
    unit: 'قطعة',
    damageType: 'damaged' as const,
    reason: '',
    location: '',
    notes: '',
  });

  const DAMAGE_TYPES = [
    { value: 'damaged', label: 'تالف', color: 'bg-red-100 text-red-800' },
    { value: 'expired', label: 'منتهي الصلاحية', color: 'bg-orange-100 text-orange-800' },
    { value: 'lost', label: 'مفقود', color: 'bg-amber-100 text-amber-800' },
    { value: 'defective', label: 'معيب', color: 'bg-purple-100 text-purple-800' },
  ];

  const STATUS_TYPES = [
    { value: 'pending', label: 'في الانتظار', color: 'bg-slate-100 text-slate-800' },
    { value: 'approved', label: 'موافق عليه', color: 'bg-blue-100 text-blue-800' },
    { value: 'disposed', label: 'تم التخلص', color: 'bg-red-100 text-red-800' },
    { value: 'recovered', label: 'تم الاسترداد', color: 'bg-green-100 text-green-800' },
  ];

  const LOCATIONS = [
    'المخزن الرئيسي',
    'المخزن الفرعي',
    'الاستقبال',
    'الشحن',
    'المعرض',
    'المكتب',
    'المختبر',
    'الورشة'
  ];

  useEffect(() => {
    loadDamagedItems();
    loadWarehouseMaterials();
  }, []);

  const loadWarehouseMaterials = () => {
    // Get materials from entries and exits
    const entries = JSON.parse(window.localStorage.getItem('warehouse_entries') || '[]');
    const exits = JSON.parse(window.localStorage.getItem('warehouse_exits') || '[]');
    
    // Extract unique material names
    const materialSet = new Set<string>();
    
    entries.forEach((entry: any) => {
      materialSet.add(entry.materialName);
    });
    
    exits.forEach((exit: any) => {
      materialSet.add(exit.materialName);
    });
    
    const materials = Array.from(materialSet).sort();
    setWarehouseMaterials(materials);
  };

  const loadDamagedItems = () => {
    const saved = window.localStorage.getItem('damaged_materials');
    if (saved) {
      setDamagedItems(JSON.parse(saved));
    }
  };

  const saveDamagedItem = () => {
    if (!formData.materialName || !formData.quantity || !formData.reason) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال جميع البيانات المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    const item: DamagedItem = {
      id: editingItem?.id || Date.now().toString(),
      materialName: formData.materialName,
      quantity: parseInt(formData.quantity) || 0,
      unit: formData.unit,
      damageType: formData.damageType,
      reason: formData.reason,
      discoveredDate: new Date().toISOString().split('T')[0],
      reportedBy: 'current_user', // In real app, get from auth context
      location: formData.location,
      status: 'pending',
      notes: formData.notes,
    };

    if (editingItem) {
      setDamagedItems(damagedItems.map(d => d.id === editingItem.id ? item : d));
      toast({
        title: 'تم التحديث',
        description: 'تم تحديث بيانات المادة التالفة',
        variant: 'success',
      });
    } else {
      setDamagedItems([...damagedItems, item]);
      toast({
        title: 'تم التسجيل',
        description: 'تم تسجيل المادة التالفة بنجاح',
        variant: 'success',
      });
    }

    window.localStorage.setItem('damaged_materials', JSON.stringify([...damagedItems, item]));
    resetForm();
    setIsCreateOpen(false);
  };

  const resetForm = () => {
    setFormData({
      materialName: '',
      quantity: '',
      unit: 'قطعة',
      damageType: 'damaged',
      reason: '',
      location: '',
      notes: '',
    });
    setEditingItem(null);
  };

  const deleteDamagedItem = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا السجل؟')) {
      const updated = damagedItems.filter(item => item.id !== id);
      setDamagedItems(updated);
      window.localStorage.setItem('damaged_materials', JSON.stringify(updated));
      
      toast({
        title: 'تم الحذف',
        description: 'تم حذف السجل بنجاح',
        variant: 'success',
      });
    }
  };

  const approveItem = (id: string) => {
    const updated = damagedItems.map(item => 
      item.id === id 
        ? { 
            ...item, 
            status: 'approved' as const, 
            approvedBy: 'current_user',
            approvedDate: new Date().toISOString().split('T')[0]
          }
        : item
    );
    setDamagedItems(updated);
    window.localStorage.setItem('damaged_materials', JSON.stringify(updated));
    
    toast({
      title: 'تمت الموافقة',
      description: 'تمت الموافقة على تسوية المادة التالفة',
      variant: 'success',
    });
  };

  const disposeItem = (id: string) => {
    const updated = damagedItems.map(item => 
      item.id === id 
        ? { 
            ...item, 
            status: 'disposed' as const, 
            disposalDate: new Date().toISOString().split('T')[0]
          }
        : item
    );
    setDamagedItems(updated);
    window.localStorage.setItem('damaged_materials', JSON.stringify(updated));
    
    toast({
      title: 'تم التخلص',
      description: 'تم تسجيل التخلص من المادة التالفة',
      variant: 'success',
    });
  };

  const recoverItem = (id: string) => {
    const updated = damagedItems.map(item => 
      item.id === id 
        ? { ...item, status: 'recovered' as const }
        : item
    );
    setDamagedItems(updated);
    window.localStorage.setItem('damaged_materials', JSON.stringify(updated));
    
    toast({
      title: 'تم الاسترداد',
      description: 'تم استرداد قيمة المادة التالفة',
      variant: 'success',
    });
  };

  const filteredItems = damagedItems.filter(item => {
    const matchesSearch = item.materialName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.reason.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesType = typeFilter === 'all' || item.damageType === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  const calculateStats = (): DamageStats => {
    const stats: DamageStats = {
      totalItems: damagedItems.length,
      pendingItems: damagedItems.filter(item => item.status === 'pending').length,
      approvedItems: damagedItems.filter(item => item.status === 'approved').length,
      disposedItems: damagedItems.filter(item => item.status === 'disposed').length,
      recoveredItems: damagedItems.filter(item => item.status === 'recovered').length,
      byType: {},
      byStatus: {},
    };

    // Calculate by type
    DAMAGE_TYPES.forEach(type => {
      stats.byType[type.value] = damagedItems.filter(item => item.damageType === type.value).length;
    });

    // Calculate by status
    STATUS_TYPES.forEach(status => {
      stats.byStatus[status.value] = damagedItems.filter(item => item.status === status.value).length;
    });

    return stats;
  };

  const stats = calculateStats();

  const exportToCSV = () => {
    const csv = [
      ['المادة', 'الكمية', 'الوحدة', 'نوع التلف', 'السبب', 'الموقع', 'الحالة', 'تاريخ الاكتشاف'],
      ...filteredItems.map(item => [
        item.materialName,
        item.quantity,
        item.unit,
        DAMAGE_TYPES.find(t => t.value === item.damageType)?.label || item.damageType,
        item.reason,
        item.location,
        STATUS_TYPES.find(s => s.value === item.status)?.label || item.status,
        item.discoveredDate
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `المواد_التالفة_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    toast({
      title: 'تم التصدير',
      description: 'تم تصدير التقرير بنجاح',
      variant: 'success',
    });
  };

  const getDamageTypeBadge = (type: string) => {
    const damageType = DAMAGE_TYPES.find(t => t.value === type);
    return damageType ? (
      <Badge className={damageType.color}>
        {damageType.label}
      </Badge>
    ) : (
      <Badge variant="secondary">{type}</Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const statusType = STATUS_TYPES.find(s => s.value === status);
    return statusType ? (
      <Badge className={statusType.color}>
        {statusType.label}
      </Badge>
    ) : (
      <Badge variant="secondary">{status}</Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">المواد التالفة</h1>
          <p className="text-slate-500">تسجيل وإدارة المواد التالفة والمعيبة</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={exportToCSV}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            تصدير
          </Button>
          <Button
            onClick={() => {
              resetForm();
              setIsCreateOpen(true);
            }}
            className="gap-2 bg-red-600 hover:bg-red-700"
          >
            <AlertTriangle className="h-4 w-4" />
            تسجيل مادة تالفة
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">إجمالي المواد</p>
                <p className="text-2xl font-bold text-slate-700">{stats.totalItems}</p>
              </div>
              <Package className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">في الانتظار</p>
                <p className="text-2xl font-bold text-amber-700">{stats.pendingItems}</p>
              </div>
              <Clock className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">موافق عليه</p>
                <p className="text-2xl font-bold text-blue-700">{stats.approvedItems}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">تم التخلص</p>
                <p className="text-2xl font-bold text-red-700">{stats.disposedItems}</p>
              </div>
              <Trash2 className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Damage Type Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">توزيع أنواع التلف</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {DAMAGE_TYPES.map(type => (
              <div key={type.value} className="text-center">
                <div className={`p-3 rounded-lg ${type.color}`}>
                  <p className="text-2xl font-bold">{stats.byType[type.value] || 0}</p>
                  <p className="text-sm">{type.label}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="البحث عن مادة أو سبب..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
        </div>
        
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="الحالة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الحالات</SelectItem>
            {STATUS_TYPES.map((status) => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="نوع التلف" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الأنواع</SelectItem>
            {DAMAGE_TYPES.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Damaged Items Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            سجل المواد التالفة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المادة</TableHead>
                <TableHead>الكمية</TableHead>
                <TableHead>نوع التلف</TableHead>
                <TableHead>السبب</TableHead>
                <TableHead>الموقع</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>التاريخ</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.materialName}</TableCell>
                  <TableCell>{item.quantity} {item.unit}</TableCell>
                  <TableCell>{getDamageTypeBadge(item.damageType)}</TableCell>
                  <TableCell className="max-w-xs truncate">{item.reason}</TableCell>
                  <TableCell>{item.location}</TableCell>
                                    <TableCell>{getStatusBadge(item.status)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      <span className="text-sm">
                        {new Date(item.discoveredDate).toLocaleDateString('ar-SA')}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedItem(item);
                          setIsDetailsOpen(true);
                        }}
                        className="p-1"
                      >
                        <Eye className="h-3 w-3" />
                      </Button>
                      
                      {item.status === 'pending' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => approveItem(item.id)}
                          className="p-1 text-blue-600"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                        </Button>
                      )}
                      
                      {item.status === 'approved' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => disposeItem(item.id)}
                          className="p-1 text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                      
                      {item.status === 'approved' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => recoverItem(item.id)}
                          className="p-1 text-green-600"
                        >
                          <Package className="h-3 w-3" />
                        </Button>
                      )}
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteDamagedItem(item.id)}
                        className="p-1 text-red-600"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit Damaged Item Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? 'تعديل مادة تالفة' : 'تسجيل مادة تالفة'}
            </DialogTitle>
            <DialogDescription>
              {editingItem ? 'تعديل بيانات المادة التالفة' : 'تسجيل مادة جديدة في قائمة التالف'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="material-name">اسم المادة</Label>
                <Select 
                  value={formData.materialName} 
                  onValueChange={(value) => setFormData({ ...formData, materialName: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر المادة من المخزن" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouseMaterials.map((material) => (
                      <SelectItem key={material} value={material}>
                        {material}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="quantity">الكمية</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  placeholder="أدخل الكمية"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="unit">الوحدة</Label>
                <Input
                  id="unit"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="الوحدة"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="damage-type">نوع التلف</Label>
                <Select 
                  value={formData.damageType} 
                  onValueChange={(value: any) => setFormData({ ...formData, damageType: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DAMAGE_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">سبب التلف</Label>
              <Input
                id="reason"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="أدخل سبب التلف"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">الموقع</Label>
              <Select 
                value={formData.location} 
                onValueChange={(value) => setFormData({ ...formData, location: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر الموقع" />
                </SelectTrigger>
                <SelectContent>
                  {LOCATIONS.map((location) => (
                    <SelectItem key={location} value={location}>
                      {location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">ملاحظات إضافية</Label>
              <Input
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="ملاحظات إضافية..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              onClick={saveDamagedItem}
              className="gap-2 bg-red-600 hover:bg-red-700"
            >
              <Save className="h-4 w-4" />
              {editingItem ? 'تحديث' : 'تسجيل'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Item Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              تفاصيل المادة التالفة
            </DialogTitle>
          </DialogHeader>
          
          {selectedItem && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-600">المادة</Label>
                  <p className="font-medium">{selectedItem.materialName}</p>
                </div>
                <div>
                  <Label className="text-slate-600">الكمية</Label>
                  <p className="font-medium">{selectedItem.quantity} {selectedItem.unit}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-600">نوع التلف</Label>
                  <div>{getDamageTypeBadge(selectedItem.damageType)}</div>
                </div>
                <div>
                  <Label className="text-slate-600">الحالة</Label>
                  <div>{getStatusBadge(selectedItem.status)}</div>
                </div>
              </div>

              <div>
                <Label className="text-slate-600">سبب التلف</Label>
                <p className="font-medium">{selectedItem.reason}</p>
              </div>

              <div>
                <Label className="text-slate-600">الموقع</Label>
                <p className="font-medium">{selectedItem.location}</p>
              </div>

              <div>
                <Label className="text-slate-600">ملاحظات</Label>
                <p className="font-medium">{selectedItem.notes || 'لا توجد ملاحظات'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-600">تاريخ الاكتشاف</Label>
                  <p className="font-medium">
                    {new Date(selectedItem.discoveredDate).toLocaleDateString('ar-SA')}
                  </p>
                </div>
                <div>
                  <Label className="text-slate-600">المبلغ من قبل</Label>
                  <p className="font-medium">{selectedItem.reportedBy}</p>
                </div>
              </div>

              {selectedItem.approvedDate && (
                <div>
                  <Label className="text-slate-600">تاريخ الموافقة</Label>
                  <p className="font-medium">
                    {new Date(selectedItem.approvedDate).toLocaleDateString('ar-SA')}
                  </p>
                </div>
              )}

              {selectedItem.disposalDate && (
                <div>
                  <Label className="text-slate-600">تاريخ التخلص</Label>
                  <p className="font-medium">
                    {new Date(selectedItem.disposalDate).toLocaleDateString('ar-SA')}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDetailsOpen(false)}
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
