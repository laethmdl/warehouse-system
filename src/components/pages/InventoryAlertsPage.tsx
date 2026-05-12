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
  Bell, 
  BellRing, 
  BellOff,
  Settings,
  Save,
  X,
  TrendingDown,
  Package,
  Eye,
  EyeOff,
  Search
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { WarehouseEntry, WarehouseExit } from '@/types';

interface InventoryAlert {
  id: string;
  materialName: string;
  currentStock: number;
  minStock: number;
  unit: string;
  status: 'critical' | 'warning' | 'normal';
  lastUpdated: string;
  enabled: boolean;
}

export default function InventoryAlertsPage() {
  const [alerts, setAlerts] = useState<InventoryAlert[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDisabled, setShowDisabled] = useState(false);
  const [editingAlert, setEditingAlert] = useState<InventoryAlert | null>(null);

  // Load alerts from localStorage
  useEffect(() => {
    loadAlerts();
    calculateCurrentStock();
  }, []);

  const loadAlerts = () => {
    const savedAlerts = window.localStorage.getItem('inventory_alerts');
    if (savedAlerts) {
      setAlerts(JSON.parse(savedAlerts));
    }
  };

  const calculateCurrentStock = () => {
    // Get entries and exits
    const entries: WarehouseEntry[] = JSON.parse(window.localStorage.getItem('warehouse_entries') || '[]');
    const exits: WarehouseExit[] = JSON.parse(window.localStorage.getItem('warehouse_exits') || '[]');

    // Calculate stock for each material
    const stockMap = new Map<string, number>();

    entries.forEach(entry => {
      const current = stockMap.get(entry.materialName) || 0;
      stockMap.set(entry.materialName, current + entry.quantity);
    });

    exits.forEach(exit => {
      const current = stockMap.get(exit.materialName) || 0;
      stockMap.set(exit.materialName, current - exit.quantity);
    });

    // Update alerts with current stock
    const savedAlerts = JSON.parse(window.localStorage.getItem('inventory_alerts') || '[]');
    const updatedAlerts = savedAlerts.map((alert: any) => {
      const currentStock = stockMap.get(alert.materialName) || 0;
      let status: 'critical' | 'warning' | 'normal' = 'normal';
      
      if (currentStock <= alert.minStock * 0.5) {
        status = 'critical';
      } else if (currentStock <= alert.minStock) {
        status = 'warning';
      }

      return {
        ...alert,
        currentStock,
        status,
        lastUpdated: new Date().toISOString()
      };
    });

    // Add new materials that don't have alerts
    stockMap.forEach((stock, materialName) => {
      const exists = savedAlerts.find((a: any) => a.materialName === materialName);
      if (!exists) {
        updatedAlerts.push({
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          materialName,
          currentStock: stock,
          minStock: 10, // Default minimum
          unit: 'قطعة', // Default unit
          status: stock <= 10 ? 'warning' : 'normal',
          lastUpdated: new Date().toISOString(),
          enabled: true
        });
      }
    });

    setAlerts(updatedAlerts);
    window.localStorage.setItem('inventory_alerts', JSON.stringify(updatedAlerts));
  };

  const saveAlert = (alert: InventoryAlert) => {
    const updatedAlerts = alerts.map(a => a.id === alert.id ? alert : a);
    setAlerts(updatedAlerts);
    window.localStorage.setItem('inventory_alerts', JSON.stringify(updatedAlerts));
    
    toast({
      title: 'تم الحفظ',
      description: `تم تحديث تنبيه المادة: ${alert.materialName}`,
      variant: 'success',
    });
  };

  const toggleAlert = (id: string) => {
    const updatedAlerts = alerts.map(alert => 
      alert.id === id ? { ...alert, enabled: !alert.enabled } : alert
    );
    setAlerts(updatedAlerts);
    window.localStorage.setItem('inventory_alerts', JSON.stringify(updatedAlerts));
  };

  const deleteAlert = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا التنبيه؟')) {
      const updatedAlerts = alerts.filter(alert => alert.id !== id);
      setAlerts(updatedAlerts);
      window.localStorage.setItem('inventory_alerts', JSON.stringify(updatedAlerts));
      
      toast({
        title: 'تم الحذف',
        description: 'تم حذف التنبيه بنجاح',
        variant: 'success',
      });
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    const matchesSearch = alert.materialName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = showDisabled || alert.enabled;
    return matchesSearch && matchesFilter;
  });

  const criticalCount = alerts.filter(a => a.status === 'critical' && a.enabled).length;
  const warningCount = alerts.filter(a => a.status === 'warning' && a.enabled).length;
  const normalCount = alerts.filter(a => a.status === 'normal' && a.enabled).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">تنبيهات المخزون</h1>
          <p className="text-slate-500">مراقبة مستويات المخزون وتنبيهات النقص</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setShowDisabled(!showDisabled)}
            className="gap-2"
          >
            {showDisabled ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showDisabled ? 'إخفاء المعطل' : 'عرض الكل'}
          </Button>
          <Button
            onClick={() => setIsSettingsOpen(true)}
            className="gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Settings className="h-4 w-4" />
            إعدادات التنبيهات
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-red-600 font-medium">نقص حرج</p>
                <p className="text-2xl font-bold text-red-700">{criticalCount}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-amber-600 font-medium">نقص متوسط</p>
                <p className="text-2xl font-bold text-amber-700">{warningCount}</p>
              </div>
              <Bell className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">مخزون آمن</p>
                <p className="text-2xl font-bold text-green-700">{normalCount}</p>
              </div>
              <Package className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-slate-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">إجمالي المواد</p>
                <p className="text-2xl font-bold text-slate-700">{alerts.length}</p>
              </div>
              <BellRing className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="البحث عن مادة..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
        </div>
      </div>

      {/* Alerts Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            قائمة التنبيهات
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المادة</TableHead>
                <TableHead>الرصيد الحالي</TableHead>
                <TableHead>الحد الأدنى</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>التنبيه</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAlerts.map((alert) => (
                <TableRow key={alert.id}>
                  <TableCell className="font-medium">{alert.materialName}</TableCell>
                  <TableCell>
                    <span className={`font-bold ${
                      alert.status === 'critical' ? 'text-red-600' :
                      alert.status === 'warning' ? 'text-amber-600' : 'text-green-600'
                    }`}>
                      {alert.currentStock} {alert.unit}
                    </span>
                  </TableCell>
                  <TableCell>{alert.minStock} {alert.unit}</TableCell>
                  <TableCell>
                    <Badge variant={
                      alert.status === 'critical' ? 'destructive' :
                      alert.status === 'warning' ? 'secondary' : 'default'
                    }>
                      {alert.status === 'critical' ? 'حرج' :
                       alert.status === 'warning' ? 'تحذير' : 'آمن'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleAlert(alert.id)}
                      className="p-2"
                    >
                      {alert.enabled ? 
                        <Bell className="h-4 w-4 text-green-600" /> : 
                        <BellOff className="h-4 w-4 text-slate-400" />
                      }
                    </Button>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingAlert(alert)}
                        className="gap-1"
                      >
                        <Settings className="h-3 w-3" />
                        تعديل
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteAlert(alert.id)}
                        className="gap-1 text-red-600 hover:text-red-700"
                      >
                        <X className="h-3 w-3" />
                        حذف
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit Alert Dialog */}
      <Dialog open={!!editingAlert} onOpenChange={() => setEditingAlert(null)}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>تعديل تنبيه المادة</DialogTitle>
            <DialogDescription>
              تعديل الحد الأدنى للمخزون وإعدادات التنبيه
            </DialogDescription>
          </DialogHeader>
          
          {editingAlert && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>المادة</Label>
                <Input value={editingAlert.materialName} disabled />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="min-stock">الحد الأدنى للمخزون</Label>
                <Input
                  id="min-stock"
                  type="number"
                  min="1"
                  value={editingAlert.minStock}
                  onChange={(e) => setEditingAlert({
                    ...editingAlert,
                    minStock: parseInt(e.target.value) || 1
                  })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="unit">الوحدة</Label>
                <Select 
                  value={editingAlert.unit} 
                  onValueChange={(value) => setEditingAlert({
                    ...editingAlert,
                    unit: value
                  })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="قطعة">قطعة</SelectItem>
                    <SelectItem value="علبة">علبة</SelectItem>
                    <SelectItem value="كرتونة">كرتونة</SelectItem>
                    <SelectItem value="لتر">لتر</SelectItem>
                    <SelectItem value="كيلو">كيلو</SelectItem>
                    <SelectItem value="متر">متر</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2 space-x-reverse">
                <input
                  type="checkbox"
                  id="enabled"
                  checked={editingAlert.enabled}
                  onChange={(e) => setEditingAlert({
                    ...editingAlert,
                    enabled: e.target.checked
                  })}
                />
                <Label htmlFor="enabled">تفعيل التنبيه</Label>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditingAlert(null)}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => {
                if (editingAlert) {
                  saveAlert(editingAlert);
                  setEditingAlert(null);
                }
              }}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
