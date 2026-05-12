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
  Search,
  TrendingUp,
  TrendingDown,
  Package,
  Calendar,
  Filter,
  Download,
  Eye,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BarChart3,
  Activity,
  Clock,
  FileText
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { WarehouseEntry, WarehouseExit } from '@/types';
import { exportMaterialTrackingToCSV } from '@/lib/csv-export';

interface MaterialMovement {
  id: string;
  date: string;
  type: 'entry' | 'exit';
  documentNumber: string;
  quantity: number;
  unit: string;
  balance: number;
  source: string; // supplier for entries, recipient for exits
  notes: string;
  createdBy: string;
}

interface MaterialSummary {
  materialName: string;
  unit: string;
  currentBalance: number;
  totalEntries: number;
  totalExits: number;
  movements: MaterialMovement[];
  lastMovement: string;
  trend: 'up' | 'down' | 'stable';
  averageMovement: number;
}

export default function MaterialTrackingPage() {
  const [materials, setMaterials] = useState<MaterialSummary[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialSummary | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    loadMaterialData();
  }, []);

  const loadMaterialData = () => {
    const entries: WarehouseEntry[] = JSON.parse(window.localStorage.getItem('warehouse_entries') || '[]');
    const exits: WarehouseExit[] = JSON.parse(window.localStorage.getItem('warehouse_exits') || '[]');

    // Group movements by material
    const materialMap = new Map<string, MaterialMovement[]>();

    // Process entries
    entries.forEach(entry => {
      const movement: MaterialMovement = {
        id: `entry-${entry.id}`,
        date: entry.date,
        type: 'entry',
        documentNumber: entry.documentNumber,
        quantity: entry.quantity,
        unit: entry.unit,
        balance: 0, // Will be calculated
        source: entry.supplierName || entry.supplier,
        notes: entry.notes,
        createdBy: entry.createdBy,
      };
      
      if (!materialMap.has(entry.materialName)) {
        materialMap.set(entry.materialName, []);
      }
      materialMap.get(entry.materialName)!.push(movement);
    });

    // Process exits
    exits.forEach(exit => {
      const movement: MaterialMovement = {
        id: `exit-${exit.id}`,
        date: exit.date,
        type: 'exit',
        documentNumber: exit.documentNumber,
        quantity: exit.quantity,
        unit: exit.unit,
        balance: 0, // Will be calculated
        source: exit.recipientName || exit.recipient,
        notes: exit.notes,
        createdBy: exit.createdBy,
      };
      
      if (!materialMap.has(exit.materialName)) {
        materialMap.set(exit.materialName, []);
      }
      materialMap.get(exit.materialName)!.push(movement);
    });

    // Calculate summaries
    const summaries: MaterialSummary[] = [];
    
    materialMap.forEach((movements, materialName) => {
      // Sort movements by date
      movements.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      
      // Calculate running balance
      let balance = 0;
      movements.forEach(movement => {
        if (movement.type === 'entry') {
          balance += movement.quantity;
        } else {
          balance -= movement.quantity;
        }
        movement.balance = balance;
      });

      // Calculate totals
      const totalEntries = movements
        .filter(m => m.type === 'entry')
        .reduce((sum, m) => sum + m.quantity, 0);
      
      const totalExits = movements
        .filter(m => m.type === 'exit')
        .reduce((sum, m) => sum + m.quantity, 0);

      // Calculate trend (based on last 5 movements)
      const recentMovements = movements.slice(-5);
      let trend: 'up' | 'down' | 'stable' = 'stable';
      
      if (recentMovements.length >= 3) {
        const firstHalf = recentMovements.slice(0, Math.floor(recentMovements.length / 2));
        const secondHalf = recentMovements.slice(Math.floor(recentMovements.length / 2));
        
        const firstAvg = firstHalf.reduce((sum, m) => sum + m.quantity, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, m) => sum + m.quantity, 0) / secondHalf.length;
        
        if (secondAvg > firstAvg * 1.2) {
          trend = 'up';
        } else if (secondAvg < firstAvg * 0.8) {
          trend = 'down';
        }
      }

      // Calculate average movement
      const averageMovement = movements.length > 0 
        ? movements.reduce((sum, m) => sum + m.quantity, 0) / movements.length 
        : 0;

      const summary: MaterialSummary = {
        materialName,
        unit: movements[0]?.unit || 'قطعة',
        currentBalance: balance,
        totalEntries,
        totalExits,
        movements,
        lastMovement: movements[movements.length - 1]?.date || '',
        trend,
        averageMovement,
      };

      summaries.push(summary);
    });

    setMaterials(summaries);
  };

  const filteredMaterials = materials.filter(material => {
    const matchesSearch = material.materialName.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (dateFilter === 'all') return matchesSearch;
    
    const materialDate = new Date(material.lastMovement);
    const now = new Date();
    
    if (dateFilter === '30days') {
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      return matchesSearch && materialDate >= thirtyDaysAgo;
    }
    
    if (dateFilter === '90days') {
      const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      return matchesSearch && materialDate >= ninetyDaysAgo;
    }
    
    if (dateFilter === 'custom' && startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      return matchesSearch && materialDate >= start && materialDate <= end;
    }
    
    return matchesSearch;
  });

const exportToCSV = (material: MaterialSummary) => {
  exportMaterialTrackingToCSV(material, `تقرير_${material.materialName}_${new Date().toISOString().split('T')[0]}.csv`);

  toast({
    title: 'تم التصدير',
    description: 'تم تصدير التقرير بنجاح',
    variant: 'success',
  });
};

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <ArrowUpRight className="h-4 w-4 text-green-600" />;
      case 'down':
        return <ArrowDownRight className="h-4 w-4 text-red-600" />;
      default:
        return <Minus className="h-4 w-4 text-slate-600" />;
    }
  };

  const getTrendColor = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      default:
        return 'text-slate-600';
    }
  };

  const totalMaterials = materials.length;
  const activeMaterials = materials.filter(m => m.currentBalance > 0).length;
  const zeroBalanceMaterials = materials.filter(m => m.currentBalance === 0).length;
  const mostActiveMaterial = materials.sort((a, b) => b.movements.length - a.movements.length)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">تتبع حركة المواد</h1>
          <p className="text-slate-500">عرض وتحليل حركة المواد في المخزن</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={loadMaterialData}
            className="gap-2"
          >
            <Activity className="h-4 w-4" />
            تحديث البيانات
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">إجمالي المواد</p>
                <p className="text-2xl font-bold text-slate-700">{totalMaterials}</p>
              </div>
              <Package className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">مواد نشطة</p>
                <p className="text-2xl font-bold text-green-700">{activeMaterials}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">رصيد صفر</p>
                <p className="text-2xl font-bold text-amber-700">{zeroBalanceMaterials}</p>
              </div>
              <Minus className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">الأكثر نشاطاً</p>
                <p className="text-lg font-bold text-slate-700 truncate">
                  {mostActiveMaterial?.materialName || 'لا يوجد'}
                </p>
                <p className="text-xs text-slate-500">
                  {mostActiveMaterial?.movements.length || 0} حركة
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="البحث عن مادة..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
        </div>
        
        <Select value={dateFilter} onValueChange={setDateFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="فلترة التاريخ" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الفترات</SelectItem>
            <SelectItem value="30days">آخر 30 يوم</SelectItem>
            <SelectItem value="90days">آخر 90 يوم</SelectItem>
            <SelectItem value="custom">فترة مخصصة</SelectItem>
          </SelectContent>
        </Select>

        {dateFilter === 'custom' && (
          <>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="من تاريخ"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="إلى تاريخ"
            />
          </>
        )}
      </div>

      {/* Materials Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            ملخص حركة المواد
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المادة</TableHead>
                <TableHead>الرصيد الحالي</TableHead>
                <TableHead>إجمالي الإدخال</TableHead>
                <TableHead>إجمالي الإخراج</TableHead>
                <TableHead>عدد الحركات</TableHead>
                <TableHead>الاتجاه</TableHead>
                <TableHead>آخر حركة</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMaterials.map((material) => (
                <TableRow key={material.materialName}>
                  <TableCell className="font-medium">{material.materialName}</TableCell>
                  <TableCell>
                    <span className={`font-bold ${
                      material.currentBalance === 0 ? 'text-amber-600' :
                      material.currentBalance > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {material.currentBalance} {material.unit}
                    </span>
                  </TableCell>
                  <TableCell className="text-green-600">
                    +{material.totalEntries} {material.unit}
                  </TableCell>
                  <TableCell className="text-red-600">
                    -{material.totalExits} {material.unit}
                  </TableCell>
                  <TableCell>{material.movements.length}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {getTrendIcon(material.trend)}
                      <span className={`text-sm ${getTrendColor(material.trend)}`}>
                        {material.trend === 'up' ? 'صاعد' :
                         material.trend === 'down' ? 'هابط' : 'مستقر'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" />
                      <span className="text-sm">
                        {material.lastMovement ? 
                          new Date(material.lastMovement).toLocaleDateString('ar-SA') : 
                          'لا يوجد'
                        }
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedMaterial(material);
                          setIsDetailsOpen(true);
                        }}
                        className="gap-1"
                      >
                        <Eye className="h-3 w-3" />
                        تفاصيل
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => exportToCSV(material)}
                        className="gap-1"
                      >
                        <Download className="h-3 w-3" />
                        تصدير
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Material Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              تفاصيل حركة المادة: {selectedMaterial?.materialName}
            </DialogTitle>
            <DialogDescription>
              عرض جميع حركات المادة وتفاصيل الرصيد
            </DialogDescription>
          </DialogHeader>
          
          {selectedMaterial && (
            <div className="space-y-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-sm text-slate-600">الرصيد الحالي</p>
                    <p className="text-xl font-bold text-blue-600">
                      {selectedMaterial.currentBalance} {selectedMaterial.unit}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-sm text-slate-600">متوسط الحركة</p>
                    <p className="text-xl font-bold text-slate-700">
                      {selectedMaterial.averageMovement.toFixed(1)} {selectedMaterial.unit}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-sm text-slate-600">إجمالي الإدخال</p>
                    <p className="text-xl font-bold text-green-600">
                      {selectedMaterial.totalEntries} {selectedMaterial.unit}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-sm text-slate-600">إجمالي الإخراج</p>
                    <p className="text-xl font-bold text-red-600">
                      {selectedMaterial.totalExits} {selectedMaterial.unit}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Movements Table */}
              <div className="border rounded-lg">
                <Table>
                  <TableHeader className="bg-slate-100">
                    <TableRow>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>النوع</TableHead>
                      <TableHead>رقم المستند</TableHead>
                      <TableHead>الكمية</TableHead>
                      <TableHead>الرصيد بعد الحركة</TableHead>
                      <TableHead>الجهة</TableHead>
                      <TableHead>ملاحظات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedMaterial.movements.map((movement) => (
                      <TableRow key={movement.id}>
                        <TableCell>
                          {new Date(movement.date).toLocaleDateString('ar-SA')}
                        </TableCell>
                        <TableCell>
                          <Badge variant={movement.type === 'entry' ? 'default' : 'secondary'}>
                            {movement.type === 'entry' ? 'إدخال' : 'إخراج'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <code className="bg-slate-100 px-2 py-1 rounded text-sm">
                            {movement.documentNumber}
                          </code>
                        </TableCell>
                        <TableCell>
                          <span className={`font-bold ${
                            movement.type === 'entry' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {movement.type === 'entry' ? '+' : '-'}{movement.quantity} {movement.unit}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`font-bold ${
                            movement.balance === 0 ? 'text-amber-600' :
                            movement.balance > 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {movement.balance} {movement.unit}
                          </span>
                        </TableCell>
                        <TableCell>{movement.source}</TableCell>
                        <TableCell className="max-w-xs truncate">
                          {movement.notes || '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => exportToCSV(selectedMaterial!)}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              تصدير CSV
            </Button>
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
