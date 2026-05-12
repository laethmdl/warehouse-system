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
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Database,
  Download,
  Upload,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Settings,
  Play,
  Pause,
  RefreshCw,
  Trash2,
  Eye,
  FileText,
  HardDrive,
  Cloud,
  Save,
  RotateCcw,
  Shield,
  Activity
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface BackupRecord {
  id: string;
  name: string;
  type: 'manual' | 'automatic' | 'scheduled';
  status: 'completed' | 'in_progress' | 'failed' | 'cancelled';
  size: number;
  location: 'local' | 'cloud' | 'both';
  createdAt: string;
  completedAt?: string;
  createdBy: string;
  description: string;
  dataTypes: string[];
  compression: boolean;
  encryption: boolean;
  checksum?: string;
  error?: string;
}

interface BackupSettings {
  automaticBackup: boolean;
  backupFrequency: 'daily' | 'weekly' | 'monthly';
  backupTime: string;
  retentionDays: number;
  compressionEnabled: boolean;
  encryptionEnabled: boolean;
  cloudBackup: boolean;
  cloudProvider: 'none' | 'google-drive' | 'dropbox' | 'onedrive';
  selectedDataTypes: string[];
  maxBackupSize: number;
  emailNotifications: boolean;
}

interface RestoreRecord {
  id: string;
  backupId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  startedAt: string;
  completedAt?: string;
  restoredBy: string;
  dataTypes: string[];
  preview?: any;
  error?: string;
}

const DATA_TYPES = [
  { id: 'entries', name: 'الإدخال المخزني', description: 'جميع سجلات الإدخال' },
  { id: 'exits', name: 'الإخراج المخزني', description: 'جميع سجلات الإخراج' },
  { id: 'inventory', name: 'بيانات الجرد', description: 'بيانات الجرد الحالية' },
  { id: 'users', name: 'المستخدمين', description: 'بيانات المستخدمين والصلاحيات' },
  { id: 'damaged', name: 'المواد التالفة', description: 'سجلات المواد التالفة' },
  { id: 'barcode', name: 'الباركود', description: 'بيانات الباركود و QR' },
  { id: 'templates', name: 'القوالب', description: 'قوالب الإدخال المحفوظة' },
  { id: 'settings', name: 'الإعدادات', description: 'إعدادات النظام' },
];

const CLOUD_PROVIDERS = [
  { id: 'none', name: 'بدون', description: 'لا تستخدم التخزين السحابي' },
  { id: 'google-drive', name: 'Google Drive', description: 'Google Drive' },
  { id: 'dropbox', name: 'Dropbox', description: 'Dropbox' },
  { id: 'onedrive', name: 'OneDrive', description: 'Microsoft OneDrive' },
];

export default function BackupSystemPage() {
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [restores, setRestores] = useState<RestoreRecord[]>([]);
  const [settings, setSettings] = useState<BackupSettings>({
    automaticBackup: true,
    backupFrequency: 'daily',
    backupTime: '02:00',
    retentionDays: 30,
    compressionEnabled: true,
    encryptionEnabled: false,
    cloudBackup: false,
    cloudProvider: 'none',
    selectedDataTypes: DATA_TYPES.map(t => t.id),
    maxBackupSize: 1000, // MB
    emailNotifications: true,
  });
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isRestoreOpen, setIsRestoreOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<BackupRecord | null>(null);
  const [selectedRestore, setSelectedRestore] = useState<RestoreRecord | null>(null);
  const [backupFormData, setBackupFormData] = useState({
    name: '',
    description: '',
    selectedTypes: DATA_TYPES.map(t => t.id),
    compression: true,
    encryption: false,
    location: 'local' as 'local' | 'cloud' | 'both',
  });
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  useEffect(() => {
    loadBackups();
    loadRestores();
    loadSettings();
  }, []);

  const loadBackups = () => {
    const saved = window.localStorage.getItem('backup_records');
    if (saved) {
      setBackups(JSON.parse(saved));
    }
  };

  const loadRestores = () => {
    const saved = window.localStorage.getItem('restore_records');
    if (saved) {
      setRestores(JSON.parse(saved));
    }
  };

  const loadSettings = () => {
    const saved = window.localStorage.getItem('backup_settings');
    if (saved) {
      setSettings(JSON.parse(saved));
    }
  };

  const saveSettings = (newSettings: BackupSettings) => {
    setSettings(newSettings);
    window.localStorage.setItem('backup_settings', JSON.stringify(newSettings));
    toast({
      title: 'تم حفظ الإعدادات',
      description: 'تم حفظ إعدادات النسخ الاحتياطي بنجاح',
      variant: 'success',
    });
  };

  const createBackup = async () => {
    if (!backupFormData.name || backupFormData.selectedTypes.length === 0) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال اسم النسخة الاحتياطية واختيار بيانات واحدة على الأقل',
        variant: 'destructive',
      });
      return;
    }

    setIsCreatingBackup(true);

    const backup: BackupRecord = {
      id: Date.now().toString(),
      name: backupFormData.name,
      type: 'manual',
      status: 'in_progress',
      size: 0,
      location: backupFormData.location,
      createdAt: new Date().toISOString(),
      createdBy: 'current_user',
      description: backupFormData.description,
      dataTypes: backupFormData.selectedTypes,
      compression: backupFormData.compression,
      encryption: backupFormData.encryption,
    };

    setBackups([backup, ...backups]);
    window.localStorage.setItem('backup_records', JSON.stringify([backup, ...backups]));

    // Simulate backup process
    setTimeout(() => {
      const completedBackup: BackupRecord = {
        ...backup,
        status: 'completed',
        size: Math.floor(Math.random() * 100) + 10, // Random size in MB
        completedAt: new Date().toISOString(),
        checksum: Math.random().toString(36).substring(7),
      };

      setBackups(prev => prev.map(b => b.id === backup.id ? completedBackup : b));
      
      const allBackups = JSON.parse(window.localStorage.getItem('backup_records') || '[]');
      const updatedBackups = allBackups.map((b: BackupRecord) => 
        b.id === backup.id ? completedBackup : b
      );
      window.localStorage.setItem('backup_records', JSON.stringify(updatedBackups));

      // Actually backup the data
      const backupData: any = {};
      backupFormData.selectedTypes.forEach(type => {
        const data = window.localStorage.getItem(type === 'settings' ? 'backup_settings' : `${type}_data`);
        if (data) {
          backupData[type] = JSON.parse(data);
        }
      });

      const backupFileName = `backup_${backup.id}_${new Date().toISOString().split('T')[0]}.json`;
      window.localStorage.setItem(`backup_file_${backup.id}`, JSON.stringify(backupData));

      setIsCreatingBackup(false);
      setIsCreateOpen(false);
      
      toast({
        title: 'تم إنشاء النسخة الاحتياطية',
        description: `تم إنشاء نسخة احتياطية "${backupFormData.name}" بنجاح`,
        variant: 'success',
      });

      // Reset form
      setBackupFormData({
        name: '',
        description: '',
        selectedTypes: DATA_TYPES.map(t => t.id),
        compression: true,
        encryption: false,
        location: 'local',
      });
    }, 2000);
  };

  const restoreBackup = async (backupId: string) => {
    setIsRestoring(true);

    const restore: RestoreRecord = {
      id: Date.now().toString(),
      backupId,
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      restoredBy: 'current_user',
      dataTypes: [],
    };

    setRestores([restore, ...restores]);
    window.localStorage.setItem('restore_records', JSON.stringify([restore, ...restores]));

    try {
      const backupFile = window.localStorage.getItem(`backup_file_${backupId}`);
      if (!backupFile) {
        throw new Error('ملف النسخة الاحتياطية غير موجود');
      }

      const backupData = JSON.parse(backupFile);
      const dataTypes = Object.keys(backupData);

      // Simulate restore process
      setTimeout(() => {
        dataTypes.forEach(type => {
          const key = type === 'settings' ? 'backup_settings' : `${type}_data`;
          window.localStorage.setItem(key, JSON.stringify(backupData[type]));
        });

        const completedRestore: RestoreRecord = {
          ...restore,
          status: 'completed',
          completedAt: new Date().toISOString(),
          dataTypes,
          preview: backupData,
        };

        setRestores(prev => prev.map(r => r.id === restore.id ? completedRestore : r));
        
        const allRestores = JSON.parse(window.localStorage.getItem('restore_records') || '[]');
        const updatedRestores = allRestores.map((r: RestoreRecord) => 
          r.id === restore.id ? completedRestore : r
        );
        window.localStorage.setItem('restore_records', JSON.stringify(updatedRestores));

        setIsRestoring(false);
        setIsRestoreOpen(false);
        
        toast({
          title: 'تم استعادة البيانات',
          description: `تم استعادة ${dataTypes.length} أنواع من البيانات بنجاح`,
          variant: 'success',
        });
      }, 1500);
    } catch (error) {
      const failedRestore: RestoreRecord = {
        ...restore,
        status: 'failed',
        completedAt: new Date().toISOString(),
        error: 'فشل استعادة البيانات',
      };

      setRestores(prev => prev.map(r => r.id === restore.id ? failedRestore : r));
      setIsRestoring(false);
      
      toast({
        title: 'فشل الاستعادة',
        description: 'حدث خطأ أثناء استعادة البيانات',
        variant: 'destructive',
      });
    }
  };

  const deleteBackup = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذه النسخة الاحتياطية؟')) {
      const updated = backups.filter(b => b.id !== id);
      setBackups(updated);
      window.localStorage.setItem('backup_records', JSON.stringify(updated));
      
      // Delete backup file
      window.localStorage.removeItem(`backup_file_${id}`);
      
      toast({
        title: 'تم الحذف',
        description: 'تم حذف النسخة الاحتياطية بنجاح',
        variant: 'success',
      });
    }
  };

  const downloadBackup = (backup: BackupRecord) => {
    const backupFile = window.localStorage.getItem(`backup_file_${backup.id}`);
    if (!backupFile) {
      toast({
        title: 'خطأ',
        description: 'ملف النسخة الاحتياطية غير موجود',
        variant: 'destructive',
      });
      return;
    }

    const blob = new Blob([backupFile], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${backup.name}_${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    toast({
      title: 'تم التحميل',
      description: 'تم تحميل ملف النسخة الاحتياطية',
      variant: 'success',
    });
  };

  const uploadBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result as string;
        const backupData = JSON.parse(data);
        
        const backup: BackupRecord = {
          id: Date.now().toString(),
          name: file.name.replace('.json', ''),
          type: 'manual',
          status: 'completed',
          size: file.size / (1024 * 1024), // Convert to MB
          location: 'local',
          createdAt: new Date().toISOString(),
          completedAt: new Date().toISOString(),
          createdBy: 'upload',
          description: 'نسخة احتياطية مستوردة',
          dataTypes: Object.keys(backupData),
          compression: false,
          encryption: false,
          checksum: Math.random().toString(36).substring(7),
        };

        setBackups([backup, ...backups]);
        window.localStorage.setItem('backup_records', JSON.stringify([backup, ...backups]));
        window.localStorage.setItem(`backup_file_${backup.id}`, JSON.stringify(backupData));
        
        toast({
          title: 'تم الاستيراد',
          description: 'تم استيراد النسخة الاحتياطية بنجاح',
          variant: 'success',
        });
      } catch (error) {
        toast({
          title: 'خطأ',
          description: 'فشل استيراد الملف. يرجى التحقق من تنسيق الملف',
          variant: 'destructive',
        });
      }
    };
    
    reader.readAsText(file);
  };

  const scheduleAutomaticBackup = () => {
    // This would typically be handled by a backend service
    toast({
      title: 'تم جدولة النسخ الاحتياطي',
      description: `سيتم إنشاء نسخة احتياطية تلقائية كل ${settings.backupFrequency === 'daily' ? 'يوم' : settings.backupFrequency === 'weekly' ? 'أسبوع' : 'شهر'} في الساعة ${settings.backupTime}`,
      variant: 'success',
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800">مكتمل</Badge>;
      case 'in_progress':
        return <Badge className="bg-blue-100 text-blue-800">قيد التنفيذ</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800">فشل</Badge>;
      case 'cancelled':
        return <Badge className="bg-slate-100 text-slate-800">ملغي</Badge>;
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-800">في الانتظار</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatFileSize = (size: number) => {
    if (size < 1) return `${(size * 1024).toFixed(0)} KB`;
    return `${size.toFixed(2)} MB`;
  };

  const totalBackups = backups.length;
  const completedBackups = backups.filter(b => b.status === 'completed').length;
  const failedBackups = backups.filter(b => b.status === 'failed').length;
  const totalSize = backups.filter(b => b.status === 'completed').reduce((sum, b) => sum + b.size, 0);
  const latestBackup = backups.filter(b => b.status === 'completed')[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">النسخ الاحتياطي والاستعادة</h1>
          <p className="text-slate-500">إدارة نسخ البيانات الاحتياطية واستعادتها</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <div className="relative">
            <input
              type="file"
              accept=".json"
              onChange={uploadBackup}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Button variant="outline" className="gap-2">
              <Upload className="h-4 w-4" />
              استيراد نسخة
            </Button>
          </div>
          <Button
            variant="outline"
            onClick={() => setIsSettingsOpen(true)}
            className="gap-2"
          >
            <Settings className="h-4 w-4" />
            الإعدادات
          </Button>
          <Button
            onClick={() => {
              setBackupFormData({
                name: '',
                description: '',
                selectedTypes: DATA_TYPES.map(t => t.id),
                compression: true,
                encryption: false,
                location: 'local',
              });
              setIsCreateOpen(true);
            }}
            className="gap-2"
          >
            <Database className="h-4 w-4" />
            نسخة احتياطية جديدة
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">إجمالي النسخ</p>
                <p className="text-2xl font-bold text-slate-700">{totalBackups}</p>
              </div>
              <Database className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">مكتملة</p>
                <p className="text-2xl font-bold text-green-700">{completedBackups}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">فشلت</p>
                <p className="text-2xl font-bold text-red-700">{failedBackups}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">المساحة الإجمالية</p>
                <p className="text-2xl font-bold text-blue-700">{formatFileSize(totalSize)}</p>
              </div>
              <HardDrive className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Automatic Backup Status */}
      {settings.automaticBackup && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              النسخ الاحتياطي التلقائي
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">الجدولة: {settings.backupFrequency === 'daily' ? 'يومي' : settings.backupFrequency === 'weekly' ? 'أسبوعي' : 'شهري'}</p>
                <p className="text-sm text-slate-500">الوقت: {settings.backupTime}</p>
                <p className="text-sm text-slate-500">الاحتفاظ بالنسخ: {settings.retentionDays} يوم</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={scheduleAutomaticBackup}
                  className="gap-2"
                >
                  <Play className="h-4 w-4" />
                  تشغيل الآن
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <Pause className="h-4 w-4" />
                  إيقاف
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Backups Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            سجل النسخ الاحتياطية
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الاسم</TableHead>
                <TableHead>النوع</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>الحجم</TableHead>
                <TableHead>الموقع</TableHead>
                <TableHead>تاريخ الإنشاء</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {backups.map((backup) => (
                <TableRow key={backup.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{backup.name}</p>
                      <p className="text-sm text-slate-500">{backup.description}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {backup.type === 'manual' ? 'يدوي' : backup.type === 'automatic' ? 'تلقائي' : 'مجدول'}
                    </Badge>
                  </TableCell>
                  <TableCell>{getStatusBadge(backup.status)}</TableCell>
                  <TableCell>{formatFileSize(backup.size)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {backup.location === 'local' && (
                        <HardDrive className="h-4 w-4 text-slate-500" />
                      )}
                      {backup.location === 'cloud' && (
                        <Cloud className="h-4 w-4 text-blue-500" />
                      )}
                      {backup.location === 'both' && (
                        <>
                          <HardDrive className="h-4 w-4 text-slate-500" />
                          <Cloud className="h-4 w-4 text-blue-500" />
                        </>
                      )}
                      <span className="text-sm">
                        {backup.location === 'local' ? 'محلي' : backup.location === 'cloud' ? 'سحابي' : 'كلاهما'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      <span className="text-sm">
                        {new Date(backup.createdAt).toLocaleDateString('ar-SA')}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {backup.status === 'completed' && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedBackup(backup);
                              setIsRestoreOpen(true);
                            }}
                            className="p-1"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => downloadBackup(backup)}
                            className="p-1"
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const backupFile = window.localStorage.getItem(`backup_file_${backup.id}`);
                              if (backupFile) {
                                setSelectedBackup(backup);
                                setIsPreviewOpen(true);
                              }
                            }}
                            className="p-1"
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteBackup(backup.id)}
                        className="p-1 text-red-600"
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

      {/* Create Backup Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>إنشاء نسخة احتياطية جديدة</DialogTitle>
            <DialogDescription>
              إنشاء نسخة احتياطية من بيانات النظام
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="backup-name">اسم النسخة</Label>
                <Input
                  id="backup-name"
                  value={backupFormData.name}
                  onChange={(e) => setBackupFormData({ ...backupFormData, name: e.target.value })}
                  placeholder="أدخل اسم النسخة الاحتياطية"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="backup-location">موقع التخزين</Label>
                <Select 
                  value={backupFormData.location} 
                  onValueChange={(value: any) => setBackupFormData({ ...backupFormData, location: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="local">محلي فقط</SelectItem>
                    <SelectItem value="cloud">سحابي فقط</SelectItem>
                    <SelectItem value="both">محلي وسحابي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="backup-description">وصف</Label>
              <Input
                id="backup-description"
                value={backupFormData.description}
                onChange={(e) => setBackupFormData({ ...backupFormData, description: e.target.value })}
                placeholder="وصف النسخة الاحتياطية (اختياري)"
              />
            </div>

            <div className="space-y-2">
              <Label>اختر البيانات للنسخ الاحتياطي</Label>
              <div className="grid grid-cols-2 gap-3">
                {DATA_TYPES.map((type) => (
                  <div key={type.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`backup-${type.id}`}
                      checked={backupFormData.selectedTypes.includes(type.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setBackupFormData({
                            ...backupFormData,
                            selectedTypes: [...backupFormData.selectedTypes, type.id]
                          });
                        } else {
                          setBackupFormData({
                            ...backupFormData,
                            selectedTypes: backupFormData.selectedTypes.filter(t => t !== type.id)
                          });
                        }
                      }}
                    />
                    <Label htmlFor={`backup-${type.id}`} className="cursor-pointer">
                      <div>
                        <p className="font-medium">{type.name}</p>
                        <p className="text-sm text-slate-500">{type.description}</p>
                      </div>
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="backup-compression"
                  checked={backupFormData.compression}
                  onCheckedChange={(checked) => setBackupFormData({ ...backupFormData, compression: !!checked })}
                />
                <Label htmlFor="backup-compression">ضغط البيانات</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="backup-encryption"
                  checked={backupFormData.encryption}
                  onCheckedChange={(checked) => setBackupFormData({ ...backupFormData, encryption: !!checked })}
                />
                <Label htmlFor="backup-encryption">تشفير البيانات</Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsCreateOpen(false)}
              disabled={isCreatingBackup}
            >
              إلغاء
            </Button>
            <Button
              onClick={createBackup}
              disabled={isCreatingBackup}
              className="gap-2"
            >
              {isCreatingBackup ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  جاري الإنشاء...
                </>
              ) : (
                <>
                  <Database className="h-4 w-4" />
                  إنشاء نسخة احتياطية
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restore Dialog */}
      <Dialog open={isRestoreOpen} onOpenChange={setIsRestoreOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RotateCcw className="h-5 w-5" />
              استعادة النسخة الاحتياطية
            </DialogTitle>
            <DialogDescription>
              استعادة البيانات من نسخة احتياطية ستحل محل البيانات الحالية
            </DialogDescription>
          </DialogHeader>
          
          {selectedBackup && (
            <div className="space-y-4 py-4">
              <div>
                <Label className="text-slate-600">النسخة الاحتياطية</Label>
                <p className="font-medium">{selectedBackup.name}</p>
                <p className="text-sm text-slate-500">{selectedBackup.description}</p>
              </div>
              
              <div>
                <Label className="text-slate-600">البيانات التي سيتم استعادتها</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedBackup.dataTypes.map((type) => {
                    const dataType = DATA_TYPES.find(t => t.id === type);
                    return (
                      <Badge key={type} variant="outline">
                        {dataType?.name || type}
                      </Badge>
                    );
                  })}
                </div>
              </div>
              
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-sm text-amber-800">
                  <strong>تحذير:</strong> ستتم استبدال البيانات الحالية بالبيانات من النسخة الاحتياطية. لا يمكن التراجع عن هذه العملية.
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsRestoreOpen(false)}
              disabled={isRestoring}
            >
              إلغاء
            </Button>
            <Button
              onClick={() => selectedBackup && restoreBackup(selectedBackup.id)}
              disabled={isRestoring}
              className="gap-2 bg-amber-600 hover:bg-amber-700"
            >
              {isRestoring ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  جاري الاستعادة...
                </>
              ) : (
                <>
                  <RotateCcw className="h-4 w-4" />
                  استعادة البيانات
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              إعدادات النسخ الاحتياطي
            </DialogTitle>
            <DialogDescription>
              تكوين إعدادات النسخ الاحتياطي التلقائي
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="auto-backup"
                checked={settings.automaticBackup}
                onCheckedChange={(checked) => saveSettings({ ...settings, automaticBackup: !!checked })}
              />
              <Label htmlFor="auto-backup">تفعيل النسخ الاحتياطي التلقائي</Label>
            </div>

            {settings.automaticBackup && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="backup-frequency">التكرار</Label>
                    <Select 
                      value={settings.backupFrequency} 
                      onValueChange={(value: any) => saveSettings({ ...settings, backupFrequency: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">يومي</SelectItem>
                        <SelectItem value="weekly">أسبوعي</SelectItem>
                        <SelectItem value="monthly">شهري</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="backup-time">الوقت</Label>
                    <Input
                      id="backup-time"
                      type="time"
                      value={settings.backupTime}
                      onChange={(e) => saveSettings({ ...settings, backupTime: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="retention-days">فترة الاحتفاظ بالنسخ (أيام)</Label>
                  <Input
                    id="retention-days"
                    type="number"
                    min="1"
                    value={settings.retentionDays}
                    onChange={(e) => saveSettings({ ...settings, retentionDays: parseInt(e.target.value) || 30 })}
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="max-backup-size">الحد الأقصى لحجم النسخة (MB)</Label>
                <Input
                  id="max-backup-size"
                  type="number"
                  min="1"
                  value={settings.maxBackupSize}
                  onChange={(e) => saveSettings({ ...settings, maxBackupSize: parseInt(e.target.value) || 1000 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cloud-provider">مزود التخزين السحابي</Label>
                <Select 
                  value={settings.cloudProvider} 
                  onValueChange={(value: any) => saveSettings({ ...settings, cloudProvider: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLOUD_PROVIDERS.map((provider) => (
                      <SelectItem key={provider.id} value={provider.id}>
                        {provider.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="compression-enabled"
                  checked={settings.compressionEnabled}
                  onCheckedChange={(checked) => saveSettings({ ...settings, compressionEnabled: !!checked })}
                />
                <Label htmlFor="compression-enabled">ضغط البيانات افتراضياً</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="encryption-enabled"
                  checked={settings.encryptionEnabled}
                  onCheckedChange={(checked) => saveSettings({ ...settings, encryptionEnabled: !!checked })}
                />
                <Label htmlFor="encryption-enabled">تشفير البيانات افتراضياً</Label>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="email-notifications"
                checked={settings.emailNotifications}
                onCheckedChange={(checked) => saveSettings({ ...settings, emailNotifications: !!checked })}
              />
              <Label htmlFor="email-notifications">إشعارات البريد الإلكتروني</Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsSettingsOpen(false)}
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              معاينة النسخة الاحتياطية
            </DialogTitle>
            <DialogDescription>
              عرض محتويات النسخة الاحتياطية
            </DialogDescription>
          </DialogHeader>
          
          {selectedBackup && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-slate-600">الاسم</Label>
                  <p className="font-medium">{selectedBackup.name}</p>
                </div>
                <div>
                  <Label className="text-slate-600">الحجم</Label>
                  <p className="font-medium">{formatFileSize(selectedBackup.size)}</p>
                </div>
              </div>

              <div>
                <Label className="text-slate-600">البيانات</Label>
                <div className="mt-2 space-y-2">
                  {selectedBackup.dataTypes.map((type) => {
                    const dataType = DATA_TYPES.find(t => t.id === type);
                    return (
                      <div key={type} className="flex items-center justify-between p-2 border rounded">
                        <span className="font-medium">{dataType?.name || type}</span>
                        <Badge variant="outline">متاح</Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsPreviewOpen(false)}
            >
              إغلاق
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
