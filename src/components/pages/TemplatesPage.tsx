'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { 
  FileText,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Save,
  X,
  Search,
  Filter,
  Download,
  Upload,
  Eye,
  Play,
  Clock,
  Star,
  Archive
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { SUPPLIERS } from '@/types';

interface TemplateItem {
  id: string;
  materialName: string;
  quantity: number;
  unit: string;
  notes: string;
}

interface EntryTemplate {
  id: string;
  name: string;
  description: string;
  supplier: string;
  items: TemplateItem[];
  createdAt: string;
  lastUsed: string;
  usageCount: number;
  isFavorite: boolean;
  category: string;
}

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<EntryTemplate[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EntryTemplate | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<EntryTemplate | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    supplier: '',
    category: 'general',
  });
  const [templateItems, setTemplateItems] = useState<TemplateItem[]>([
    { id: '1', materialName: '', quantity: 0, unit: 'قطعة', notes: '' }
  ]);

  const CATEGORIES = [
    { value: 'general', label: 'عام' },
    { value: 'office', label: 'مستلزمات مكتبية' },
    { value: 'cleaning', label: 'نظافة وصيانة' },
    { value: 'technical', label: 'فني وإلكترونيات' },
    { value: 'food', label: 'مواد غذائية' },
    { value: 'medical', label: 'طبي وصيدلية' },
  ];

  const UNITS = ['قطعة', 'علبة', 'كرتونة', 'لتر', 'كيلو', 'متر', 'درزن', 'حزمة'];

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = () => {
    const saved = window.localStorage.getItem('entry_templates');
    if (saved) {
      setTemplates(JSON.parse(saved));
    } else {
      // Create default templates
      const defaultTemplates: EntryTemplate[] = [
        {
          id: '1',
          name: 'مستلزمات مكتبية شهرية',
          description: 'مستلزمات مكتبية أساسية للشهر',
          supplier: 'national_office',
          items: [
            { id: '1', materialName: 'ورق A4', quantity: 5, unit: 'رز', notes: 'ورق أبيض 80 جم' },
            { id: '2', materialName: 'أقلام حبر', quantity: 20, unit: 'قطعة', notes: 'أقلام زرقاء' },
            { id: '3', materialName: 'مفكرات', quantity: 10, unit: 'قطعة', notes: 'مفكرات صغيرة' },
          ],
          createdAt: new Date().toISOString(),
          lastUsed: new Date().toISOString(),
          usageCount: 0,
          isFavorite: true,
          category: 'office'
        },
        {
          id: '2',
          name: 'نظافة وتعقيم',
          description: 'مواد النظافة والتعقيم اليومية',
          supplier: 'administrative',
          items: [
            { id: '1', materialName: 'معقم يدي', quantity: 10, unit: 'عبوة', notes: 'سائل معقم' },
            { id: '2', materialName: 'قفازات', quantity: 100, unit: 'قطعة', notes: 'قفازات طبية' },
            { id: '3', materialName: 'مناديل ورق', quantity: 20, unit: 'عبوة', notes: 'مناديل مبللة' },
          ],
          createdAt: new Date().toISOString(),
          lastUsed: new Date().toISOString(),
          usageCount: 0,
          isFavorite: false,
          category: 'cleaning'
        }
      ];
      setTemplates(defaultTemplates);
      window.localStorage.setItem('entry_templates', JSON.stringify(defaultTemplates));
    }
  };

  const saveTemplate = () => {
    if (!formData.name || !formData.supplier) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال اسم القالب والجهة المجهزة',
        variant: 'destructive',
      });
      return;
    }

    const validItems = templateItems.filter(item => item.materialName && item.quantity > 0);
    if (validItems.length === 0) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال مادة واحدة على الأقل',
        variant: 'destructive',
      });
      return;
    }

    const template: EntryTemplate = {
      id: editingTemplate?.id || Date.now().toString(),
      name: formData.name,
      description: formData.description,
      supplier: formData.supplier,
      items: validItems,
      createdAt: editingTemplate?.createdAt || new Date().toISOString(),
      lastUsed: editingTemplate?.lastUsed || new Date().toISOString(),
      usageCount: editingTemplate?.usageCount || 0,
      isFavorite: editingTemplate?.isFavorite || false,
      category: formData.category,
    };

    if (editingTemplate) {
      setTemplates(templates.map(t => t.id === editingTemplate.id ? template : t));
      toast({
        title: 'تم التحديث',
        description: 'تم تحديث القالب بنجاح',
        variant: 'success',
      });
    } else {
      setTemplates([...templates, template]);
      toast({
        title: 'تم الإنشاء',
        description: 'تم إنشاء القالب بنجاح',
        variant: 'success',
      });
    }

    window.localStorage.setItem('entry_templates', JSON.stringify([...templates, template]));
    resetForm();
    setIsCreateOpen(false);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      supplier: '',
      category: 'general',
    });
    setTemplateItems([{ id: '1', materialName: '', quantity: 0, unit: 'قطعة', notes: '' }]);
    setEditingTemplate(null);
  };

  const deleteTemplate = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا القالب؟')) {
      const updated = templates.filter(t => t.id !== id);
      setTemplates(updated);
      window.localStorage.setItem('entry_templates', JSON.stringify(updated));
      
      toast({
        title: 'تم الحذف',
        description: 'تم حذف القالب بنجاح',
        variant: 'success',
      });
    }
  };

  const duplicateTemplate = (template: EntryTemplate) => {
    const duplicated: EntryTemplate = {
      ...template,
      id: Date.now().toString(),
      name: `${template.name} (نسخة)`,
      createdAt: new Date().toISOString(),
      usageCount: 0,
    };
    
    setTemplates([...templates, duplicated]);
    window.localStorage.setItem('entry_templates', JSON.stringify([...templates, duplicated]));
    
    toast({
      title: 'تم النسخ',
      description: 'تم نسخ القالب بنجاح',
      variant: 'success',
    });
  };

  const toggleFavorite = (id: string) => {
    const updated = templates.map(t => 
      t.id === id ? { ...t, isFavorite: !t.isFavorite } : t
    );
    setTemplates(updated);
    window.localStorage.setItem('entry_templates', JSON.stringify(updated));
  };

  const applyTemplate = (template: EntryTemplate) => {
    // Update usage count
    const updated = templates.map(t => 
      t.id === template.id 
        ? { ...t, usageCount: t.usageCount + 1, lastUsed: new Date().toISOString() }
        : t
    );
    setTemplates(updated);
    window.localStorage.setItem('entry_templates', JSON.stringify(updated));

    // Store template data for use in entries page
    const entriesData = template.items.map((item, index) => ({
      documentNumber: `${template.name}-${index + 1}`,
      date: new Date().toISOString().split('T')[0],
      supplier: template.supplier,
      supplierName: SUPPLIERS[template.supplier as keyof typeof SUPPLIERS] || template.supplier,
      materialName: item.materialName,
      quantity: item.quantity,
      unit: item.unit,
      notes: item.notes,
      createdBy: 'template',
    }));

    window.localStorage.setItem('template_entries', JSON.stringify(entriesData));
    
    toast({
      title: 'تم تطبيق القالب',
      description: `تم تحضير ${template.items.length} مواد للإدخال`,
      variant: 'success',
    });

    // Redirect to entries page
    router.push('/entries');
  };

  const addTemplateItem = () => {
    const newId = (templateItems.length + 1).toString();
    setTemplateItems([...templateItems, { id: newId, materialName: '', quantity: 0, unit: 'قطعة', notes: '' }]);
  };

  const removeTemplateItem = (id: string) => {
    if (templateItems.length > 1) {
      setTemplateItems(templateItems.filter(item => item.id !== id));
    }
  };

  const updateTemplateItem = (id: string, field: keyof TemplateItem, value: string | number) => {
    setTemplateItems(templateItems.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const favoriteCount = templates.filter(t => t.isFavorite).length;
  const mostUsed = templates.sort((a, b) => b.usageCount - a.usageCount)[0];
  const recentlyUsed = templates.sort((a, b) => 
    new Date(b.lastUsed).getTime() - new Date(a.lastUsed).getTime()
  )[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">قوالب الإدخال</h1>
          <p className="text-slate-500">إنشاء وإدارة قوالب الإدخال الجاهزة</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={() => {
              resetForm();
              setIsCreateOpen(true);
            }}
            className="gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            قالب جديد
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">إجمالي القوالب</p>
                <p className="text-2xl font-bold text-slate-700">{templates.length}</p>
              </div>
              <FileText className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">المفضلة</p>
                <p className="text-2xl font-bold text-slate-700">{favoriteCount}</p>
              </div>
              <Star className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">الأكثر استخداماً</p>
                <p className="text-lg font-bold text-slate-700 truncate">
                  {mostUsed?.name || 'لا يوجد'}
                </p>
                <p className="text-xs text-slate-500">{mostUsed?.usageCount || 0} مرة</p>
              </div>
              <Play className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">آخر استخدام</p>
                <p className="text-lg font-bold text-slate-700 truncate">
                  {recentlyUsed?.name || 'لا يوجد'}
                </p>
                <p className="text-xs text-slate-500">
                  {recentlyUsed ? new Date(recentlyUsed.lastUsed).toLocaleDateString('ar-SA') : ''}
                </p>
              </div>
              <Clock className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="البحث عن قالب..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pr-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="التصنيف" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع التصنيفات</SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.value} value={cat.value}>
                {cat.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Templates Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5" />
            قائمة القوالب
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>اسم القالب</TableHead>
                <TableHead>التصنيف</TableHead>
                <TableHead>الجهة المجهزة</TableHead>
                <TableHead>عدد المواد</TableHead>
                <TableHead>مرات الاستخدام</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTemplates.map((template) => (
                <TableRow key={template.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {template.isFavorite && <Star className="h-4 w-4 text-yellow-500 fill-current" />}
                      <div>
                        <p className="font-medium">{template.name}</p>
                        <p className="text-sm text-slate-500">{template.description}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {CATEGORIES.find(c => c.value === template.category)?.label || template.category}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {SUPPLIERS[template.supplier as keyof typeof SUPPLIERS] || template.supplier}
                  </TableCell>
                  <TableCell>{template.items.length}</TableCell>
                  <TableCell>{template.usageCount}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => applyTemplate(template)}
                        className="gap-1"
                      >
                        <Play className="h-3 w-3" />
                        استخدام
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleFavorite(template.id)}
                        className="p-1"
                      >
                        <Star className={`h-3 w-3 ${template.isFavorite ? 'text-yellow-500 fill-current' : 'text-slate-400'}`} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => duplicateTemplate(template)}
                        className="p-1"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingTemplate(template);
                          setFormData({
                            name: template.name,
                            description: template.description,
                            supplier: template.supplier,
                            category: template.category,
                          });
                          setTemplateItems(template.items);
                          setIsCreateOpen(true);
                        }}
                        className="p-1"
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteTemplate(template.id)}
                        className="p-1 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit Template Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? 'تعديل القالب' : 'إنشاء قالب جديد'}
            </DialogTitle>
            <DialogDescription>
              {editingTemplate ? 'تعديل بيانات القالب' : 'إنشاء قالب إدخال جديد'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {/* Template Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="template-name">اسم القالب</Label>
                <Input
                  id="template-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="أدخل اسم القالب"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="supplier">الجهة المجهزة</Label>
                <Select 
                  value={formData.supplier} 
                  onValueChange={(value) => setFormData({ ...formData, supplier: value })}
                >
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="description">الوصف</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="وصف القالب"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">التصنيف</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Template Items */}
            <div className="space-y-2">
              <Label>مواد القالب</Label>
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-100">
                    <TableRow>
                      <TableHead className="w-16">#</TableHead>
                      <TableHead>المادة</TableHead>
                      <TableHead className="w-24">الكمية</TableHead>
                      <TableHead className="w-24">الوحدة</TableHead>
                      <TableHead>ملاحظات</TableHead>
                      <TableHead className="w-16">حذف</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {templateItems.map((item, index) => (
                      <TableRow key={item.id}>
                        <TableCell className="text-center">{index + 1}</TableCell>
                        <TableCell>
                          <Input
                            value={item.materialName}
                            onChange={(e) => updateTemplateItem(item.id, 'materialName', e.target.value)}
                            placeholder="اسم المادة"
                            className="w-full"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity || ''}
                            onChange={(e) => updateTemplateItem(item.id, 'quantity', parseInt(e.target.value) || 0)}
                            placeholder="0"
                            className="w-full"
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            value={item.unit}
                            onValueChange={(value) => updateTemplateItem(item.id, 'unit', value)}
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
                            value={item.notes}
                            onChange={(e) => updateTemplateItem(item.id, 'notes', e.target.value)}
                            placeholder="ملاحظات..."
                            className="w-full"
                          />
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeTemplateItem(item.id)}
                            disabled={templateItems.length === 1}
                            className="h-8 w-8 p-0"
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <Button
                variant="outline"
                onClick={addTemplateItem}
                className="gap-2 mt-2"
              >
                <Plus className="h-4 w-4" />
                إضافة مادة
              </Button>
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
              onClick={saveTemplate}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              {editingTemplate ? 'تحديث' : 'إنشاء'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
