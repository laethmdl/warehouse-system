'use client';

import React, { useState, useEffect, useRef } from 'react';
import Script from 'next/script';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { 
  QrCode,
  Barcode,
  Printer,
  Scan,
  Camera,
  Search,
  Plus,
  Trash2,
  Edit2,
  Copy,
  Check,
  Package
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { printBarcodeLabel } from '@/lib/print-utils';
import { activityLogService } from '@/lib/activity-log';

interface BarcodeItem {
  id: string;
  materialName: string;
  quantity: number;
  unit: string;
  barcode: string;
  qrCode: string;
  createdAt: string;
}

export default function BarcodePage() {
  const [barcodes, setBarcodes] = useState<BarcodeItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isScanOpen, setIsScanOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [previewBarcode, setPreviewBarcode] = useState<BarcodeItem | null>(null);
  const [barcodeSize, setBarcodeSize] = useState([4]); // Default size multiplier
  const [editingBarcode, setEditingBarcode] = useState<BarcodeItem | null>(null);
  const [formData, setFormData] = useState({
    materialName: '',
  });
  const [scannedCode, setScannedCode] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [warehouseMaterials, setWarehouseMaterials] = useState<string[]>([]);


  useEffect(() => {
    loadBarcodes();
    loadWarehouseMaterials();
  }, []);

  const loadBarcodes = () => {
    const saved = window.localStorage.getItem('barcode_items');
    if (saved) {
      setBarcodes(JSON.parse(saved));
    }
  };

  const loadWarehouseMaterials = () => {
    // Get materials from entries
    const entries: any[] = JSON.parse(window.localStorage.getItem('warehouse_entries') || '[]');
    const exits: any[] = JSON.parse(window.localStorage.getItem('warehouse_exits') || '[]');
    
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

  const generateBarcode = () => {
    // Generate 8-digit numeric barcode for smaller size
    let barcode = '';
    for (let i = 0; i < 8; i++) {
      barcode += Math.floor(Math.random() * 10);
    }
    return barcode;
  };

  const generateQRCode = (data: string) => {
    // Simple QR code generation simulation
    // In real app, you'd use a QR library
    return `QR-${data}`;
  };

  const saveBarcode = () => {
    if (!formData.materialName) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال اسم المادة',
        variant: 'destructive',
      });
      return;
    }

    const barcodeItem: BarcodeItem = {
      id: editingBarcode?.id || Date.now().toString(),
      materialName: formData.materialName,
      quantity: 1,
      unit: 'قطعة',
      barcode: editingBarcode?.barcode || generateBarcode(),
      qrCode: editingBarcode?.qrCode || generateQRCode(formData.materialName),
      createdAt: editingBarcode?.createdAt || new Date().toISOString(),
    };

    if (editingBarcode) {
      setBarcodes(barcodes.map(b => b.id === editingBarcode.id ? barcodeItem : b));
      activityLogService.log('update', 'الباركود', barcodeItem.barcode, `تعديل الباركود: ${barcodeItem.materialName} - ${barcodeItem.barcode}`);
      toast({
        title: 'تم التحديث',
        description: 'تم تحديث الباركود بنجاح',
        variant: 'success',
      });
      setIsCreateOpen(false);
    } else {
      setBarcodes([...barcodes, barcodeItem]);
      window.localStorage.setItem('barcode_items', JSON.stringify([...barcodes, barcodeItem]));
      activityLogService.log('create', 'الباركود', barcodeItem.barcode, `إنشاء الباركود: ${barcodeItem.materialName} - ${barcodeItem.barcode}`);
      setPreviewBarcode(barcodeItem);
      setIsPrintPreviewOpen(true);
      toast({
        title: 'تم الإنشاء',
        description: 'تم إنشاء الباركود بنجاح',
        variant: 'success',
      });
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      materialName: '',
    });
    setEditingBarcode(null);
  };

  const deleteBarcode = (id: string) => {
    const barcode = barcodes.find(b => b.id === id);
    if (confirm('هل أنت متأكد من حذف هذا الباركود؟')) {
      const updated = barcodes.filter(b => b.id !== id);
      setBarcodes(updated);
      window.localStorage.setItem('barcode_items', JSON.stringify(updated));
      
      activityLogService.log('delete', 'الباركود', id, `حذف الباركود: ${barcode?.materialName} - ${barcode?.barcode}`);
      
      toast({
        title: 'تم الحذف',
        description: 'تم حذف الباركود بنجاح',
        variant: 'success',
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'تم النسخ',
      description: 'تم نسخ الرمز إلى الحافظة',
      variant: 'success',
    });
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsScanning(true);
      }
    } catch {
      toast({
        title: 'خطأ',
        description: 'لا يمكن الوصول إلى الكاميرا',
        variant: 'destructive',
      });
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsScanning(false);
    }
  };

  const handleScan = () => {
    // Simulate barcode scanning
    const scannedBarcode = generateBarcode();
    setScannedCode(scannedBarcode);
    
    toast({
      title: 'تم المسح',
      description: `تم مسح الباركود: ${scannedBarcode}`,
      variant: 'success',
    });
  };

  const filteredBarcodes = barcodes.filter(barcode =>
    barcode.materialName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    barcode.barcode.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <Script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js" strategy="lazyOnload" />
      <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">الباركود و QR</h1>
          <p className="text-slate-500">إنشاء ومسح الباركود ورموز QR للمواد</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setIsScanOpen(true)}
            className="gap-2"
          >
            <Scan className="h-4 w-4" />
            مسح الباركود
          </Button>
          <Button
            onClick={() => {
              resetForm();
              setIsCreateOpen(true);
            }}
            className="gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            إنشاء باركود
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">إجمالي الباركود</p>
                <p className="text-2xl font-bold text-slate-700">{barcodes.length}</p>
              </div>
              <Barcode className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">رموز QR</p>
                <p className="text-2xl font-bold text-slate-700">{barcodes.length}</p>
              </div>
              <QrCode className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">المواد المسجلة</p>
                <p className="text-2xl font-bold text-slate-700">
                  {new Set(barcodes.map(b => b.materialName)).size}
                </p>
              </div>
              <Package className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="البحث عن مادة أو باركود..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
        </div>
      </div>

      {/* Barcodes Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Barcode className="h-5 w-5" />
            قائمة الباركود
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المادة</TableHead>
                <TableHead>باركود</TableHead>
                <TableHead>QR</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBarcodes.map((barcode) => (
                <TableRow key={barcode.id}>
                  <TableCell className="font-medium">{barcode.materialName}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <code className="bg-slate-100 px-2 py-1 rounded text-sm">
                        {barcode.barcode}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(barcode.barcode)}
                        className="p-1"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <code className="bg-slate-100 px-2 py-1 rounded text-sm">
                        {barcode.qrCode}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(barcode.qrCode)}
                        className="p-1"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          printBarcodeLabel(barcode, barcodeSize[0]);
                          activityLogService.log('print', 'الباركود', barcode.barcode, `طباعة الباركود: ${barcode.materialName} - ${barcode.barcode}`);
                        }}
                        className="gap-1"
                      >
                        <Printer className="h-3 w-3" />
                        طباعة
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingBarcode(barcode);
                          setFormData({
                            materialName: barcode.materialName,
                          });
                          setIsCreateOpen(true);
                        }}
                        className="gap-1"
                      >
                        <Edit2 className="h-3 w-3" />
                        تعديل
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteBarcode(barcode.id)}
                        className="gap-1 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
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

      {/* Create/Edit Barcode Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>
              {editingBarcode ? 'تعديل الباركود' : 'إنشاء باركود جديد'}
            </DialogTitle>
            <DialogDescription>
              {editingBarcode ? 'تعديل بيانات الباركود' : 'إنشاء باركود و QR للمادة'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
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
            

            {editingBarcode && (
              <div className="space-y-2">
                <Label>الباركود الحالي</Label>
                <div className="bg-slate-100 p-2 rounded">
                  <code className="text-sm">{editingBarcode.barcode}</code>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateOpen(false)}
            >
              إلغاء
            </Button>
            {editingBarcode && (
              <Button
                variant="outline"
                onClick={() => {
                  printBarcodeLabel(editingBarcode, barcodeSize[0]);
                  activityLogService.log('print', 'الباركود', editingBarcode.barcode, `طباعة الباركود: ${editingBarcode.materialName} - ${editingBarcode.barcode}`);
                }}
                className="gap-2"
              >
                <Printer className="h-4 w-4" />
                طباعة
              </Button>
            )}
            <Button
              onClick={saveBarcode}
              className="gap-2"
            >
              <Check className="h-4 w-4" />
              {editingBarcode ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Scan Barcode Dialog */}
      <Dialog open={isScanOpen} onOpenChange={setIsScanOpen}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Scan className="h-5 w-5" />
              مسح الباركود
            </DialogTitle>
            <DialogDescription>
              استخدم الكاميرا لمسح الباركود أو أدخل الرمز يدوياً
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Camera View */}
            <div className="relative">
              <video
                ref={videoRef}
                className="w-full h-48 bg-black rounded-lg"
                autoPlay
              />
              {!isScanning && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900 bg-opacity-50 rounded-lg">
                  <Button onClick={startCamera} className="gap-2">
                    <Camera className="h-4 w-4" />
                    تشغيل الكاميرا
                  </Button>
                </div>
              )}
              {isScanning && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-white bg-opacity-90 p-4 rounded-lg">
                    <div className="animate-pulse text-center">
                      <Scan className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                      <p className="text-sm">جاري المسح...</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Manual Input */}
            <div className="space-y-2">
              <Label htmlFor="manual-scan">أو أدخل الباركود يدوياً</Label>
              <Input
                id="manual-scan"
                value={scannedCode}
                onChange={(e) => setScannedCode(e.target.value)}
                placeholder="أدخل رمز الباركود"
              />
            </div>

            {/* Scanned Result */}
            {scannedCode && (
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-sm text-green-700">
                  تم مسح: <code className="bg-green-100 px-2 py-1 rounded">{scannedCode}</code>
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                stopCamera();
                setIsScanOpen(false);
                setScannedCode('');
              }}
            >
              إغلاق
            </Button>
            <Button
              onClick={handleScan}
              className="gap-2"
            >
              <Scan className="h-4 w-4" />
              محاكاة المسح
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Print Preview Dialog */}
      <Dialog open={isPrintPreviewOpen} onOpenChange={setIsPrintPreviewOpen}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Printer className="h-5 w-5" />
              طباعة الباركود
            </DialogTitle>
            <DialogDescription>
              الباركود جاهز للطباعة
            </DialogDescription>
          </DialogHeader>
          
          {previewBarcode && (
            <div className="space-y-4 py-4">
              {/* Size Control */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">حجم الباركود: {barcodeSize[0]}x</Label>
                <Slider
                  value={barcodeSize}
                  onValueChange={setBarcodeSize}
                  max={10}
                  min={2}
                  step={1}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500">
                  <span>صغير</span>
                  <span>كبير</span>
                </div>
              </div>

              {/* Preview */}
              <div className="bg-white border-2 border-gray-300 p-8 rounded-lg text-center">
                <div className="mb-4">
                  <h3 className="text-xl font-bold">{previewBarcode.materialName}</h3>
                </div>
                <div className="bg-gray-100 p-6 rounded border-2 border-black mb-4 flex justify-center">
                  <svg id={`barcode-preview-${previewBarcode.id}`} ref={(el) => {
                    if (el && typeof window !== 'undefined') {
                      (window as any).JsBarcode?.(el, previewBarcode.barcode, {
                        format: "CODE39",
                        width: 0.1 * barcodeSize[0],
                        height: 1.5 * barcodeSize[0],
                        displayValue: true,
                        fontSize: 0.5 * barcodeSize[0],
                        margin: 0
                      });
                    }
                  }}></svg>
                </div>
                <div className="text-sm text-gray-600">
                  <p>QR: {previewBarcode.qrCode}</p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsPrintPreviewOpen(false)}
            >
              إغلاق
            </Button>
            <Button
              onClick={() => {
                if (previewBarcode) {
                  printBarcodeLabel(previewBarcode, barcodeSize[0]);
                }
                setIsPrintPreviewOpen(false);
              }}
              className="gap-2"
            >
              <Printer className="h-4 w-4" />
              طباعة
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </>
  );
}
