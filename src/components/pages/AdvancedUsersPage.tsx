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
  Users,
  UserPlus,
  Edit2,
  Trash2,
  Shield,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Search,
  Filter,
  Download,
  Upload,
  Key,
  Activity,
  Calendar,
  Mail,
  Phone,
  MapPin,
  Award,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Settings,
  Printer
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { exportToCSV } from '@/lib/csv-export';
import { printUsers } from '@/lib/print-utils';
import { activityLogService } from '@/lib/activity-log';

interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  phone: string;
  role: 'admin' | 'manager' | 'supervisor' | 'employee' | 'viewer';
  status: 'active' | 'inactive' | 'suspended';
  department: string;
  permissions: string[];
  lastLogin?: string;
  createdAt: string;
  createdBy: string;
  twoFactorEnabled: boolean;
  loginAttempts: number;
  notes: string;
}

interface Permission {
  id: string;
  name: string;
  description: string;
  category: string;
  enabled: boolean;
}

interface UserActivity {
  id: string;
  userId: string;
  action: string;
  details: string;
  timestamp: string;
  ipAddress: string;
  userAgent: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  isActive: boolean;
}

const PERMISSIONS: Permission[] = [
  // إدارة المستخدمين
  { id: 'users_view', name: 'عرض المستخدمين', description: 'عرض قائمة المستخدمين', category: 'المستخدمين', enabled: false },
  { id: 'users_create', name: 'إنشاء مستخدم', description: 'إنشاء مستخدمين جدد', category: 'المستخدمين', enabled: false },
  { id: 'users_edit', name: 'تعديل المستخدمين', description: 'تعديل بيانات المستخدمين', category: 'المستخدمين', enabled: false },
  { id: 'users_delete', name: 'حذف المستخدمين', description: 'حذف المستخدمين', category: 'المستخدمين', enabled: false },
  { id: 'users_permissions', name: 'إدارة الصلاحيات', description: 'تعديل صلاحيات المستخدمين', category: 'المستخدمين', enabled: false },
  
  // الإدخال المخزني
  { id: 'entries_view', name: 'عرض الإدخال', description: 'عرض سجلات الإدخال المخزني', category: 'الإدخال', enabled: false },
  { id: 'entries_create', name: 'إنشاء إدخال', description: 'إنشاء إدخال مخزني جديد', category: 'الإدخال', enabled: false },
  { id: 'entries_edit', name: 'تعديل الإدخال', description: 'تعديل بيانات الإدخال', category: 'الإدخال', enabled: false },
  { id: 'entries_delete', name: 'حذف الإدخال', description: 'حذف سجلات الإدخال', category: 'الإدخال', enabled: false },
  { id: 'entries_import', name: 'استيراد الإدخال', description: 'استيراد بيانات الإدخال', category: 'الإدخال', enabled: false },
  
  // الإخراج المخزني
  { id: 'exits_view', name: 'عرض الإخراج', description: 'عرض سجلات الإخراج المخزني', category: 'الإخراج', enabled: false },
  { id: 'exits_create', name: 'إنشاء إخراج', description: 'إنشاء إخراج مخزني جديد', category: 'الإخراج', enabled: false },
  { id: 'exits_edit', name: 'تعديل الإخراج', description: 'تعديل بيانات الإخراج', category: 'الإخراج', enabled: false },
  { id: 'exits_delete', name: 'حذف الإخراج', description: 'حذف سجلات الإخراج', category: 'الإخراج', enabled: false },
  
  // الجرد
  { id: 'inventory_view', name: 'عرض الجرد', description: 'عرض صفحة الجرد', category: 'الجرد', enabled: false },
  { id: 'inventory_edit', name: 'تعديل الجرد', description: 'تعديل بيانات الجرد', category: 'الجرد', enabled: false },
  { id: 'inventory_reconcile', name: 'تسوية الجرد', description: 'تسوية فروقات الجرد', category: 'الجرد', enabled: false },
  { id: 'inventory_print', name: 'طباعة الجرد', description: 'طباعة تقارير الجرد', category: 'الجرد', enabled: false },
  
  // التقارير
  { id: 'reports_view', name: 'عرض التقارير', description: 'عرض جميع التقارير', category: 'التقارير', enabled: false },
  { id: 'reports_create', name: 'إنشاء تقارير', description: 'إنشاء تقارير مخصصة', category: 'التقارير', enabled: false },
  { id: 'reports_export', name: 'تصدير التقارير', description: 'تصدير التقارير', category: 'التقارير', enabled: false },
  
  // المواد التالفة
  { id: 'damaged_view', name: 'عرض المواد التالفة', description: 'عرض سجلات المواد التالفة', category: 'المواد التالفة', enabled: false },
  { id: 'damaged_create', name: 'إنشاء مواد تالفة', description: 'تسجيل مواد تالفة جديدة', category: 'المواد التالفة', enabled: false },
  { id: 'damaged_approve', name: 'الموافقة على التالف', description: 'الموافقة على تسوية المواد التالفة', category: 'المواد التالفة', enabled: false },
  
  // الباركود
  { id: 'barcode_view', name: 'عرض الباركود', description: 'عرض سجلات الباركود', category: 'الباركود', enabled: false },
  { id: 'barcode_create', name: 'إنشاء باركود', description: 'إنشاء باركود و QR', category: 'الباركود', enabled: false },
  { id: 'barcode_delete', name: 'حذف الباركود', description: 'حذف سجلات الباركود', category: 'الباركود', enabled: false },
  
  // القوالب
  { id: 'templates_view', name: 'عرض القوالب', description: 'عرض قوالب الإدخال', category: 'القوالب', enabled: false },
  { id: 'templates_create', name: 'إنشاء قوالب', description: 'إنشاء قوالب إدخال جديدة', category: 'القوالب', enabled: false },
  { id: 'templates_edit', name: 'تعديل القوالب', description: 'تعديل القوالب الحالية', category: 'القوالب', enabled: false },
  
  // تتبع المواد
  { id: 'tracking_view', name: 'عرض التتبع', description: 'عرض تتبع حركة المواد', category: 'التتبع', enabled: false },
  { id: 'tracking_export', name: 'تصدير التتبع', description: 'تصدير بيانات التتبع', category: 'التتبع', enabled: false },
  
  // الإعدادات
  { id: 'settings_view', name: 'عرض الإعدادات', description: 'عرض إعدادات النظام', category: 'الإعدادات', enabled: false },
  { id: 'settings_edit', name: 'تعديل الإعدادات', description: 'تعديل إعدادات النظام', category: 'الإعدادات', enabled: false },
  { id: 'backup_create', name: 'إنشاء نسخ احتياطية', description: 'إنشاء نسخ احتياطية للبيانات', category: 'الإعدادات', enabled: false },
  { id: 'backup_restore', name: 'استعادة النسخ الاحتياطية', description: 'استعادة البيانات من النسخ الاحتياطية', category: 'الإعدادات', enabled: false },
];

const DEPARTMENTS = [
  'المخازن',
  'المحاسبة',
  'المشتريات',
  'المبيعات',
  'الموارد البشرية',
  'التقنية',
  'الإدارة',
  'الصيانة'
];

const ROLES: Role[] = [
  {
    id: 'admin',
    name: 'مدير النظام',
    description: 'صلاحيات كاملة على النظام',
    permissions: PERMISSIONS.map(p => p.id),
    isActive: true
  },
  {
    id: 'manager',
    name: 'مدير المخازن',
    description: 'إدارة كاملة للمخازن',
    permissions: [
      'entries_view', 'entries_create', 'entries_edit', 'entries_import',
      'exits_view', 'exits_create', 'exits_edit',
      'inventory_view', 'inventory_edit', 'inventory_reconcile', 'inventory_print',
      'reports_view', 'reports_create', 'reports_export',
      'damaged_view', 'damaged_create', 'damaged_approve',
      'barcode_view', 'barcode_create',
      'templates_view', 'templates_create', 'templates_edit',
      'tracking_view', 'tracking_export'
    ],
    isActive: true
  },
  {
    id: 'supervisor',
    name: 'مشرف المخزن',
    description: 'إدارة يومية للمخزن',
    permissions: [
      'entries_view', 'entries_create', 'entries_edit',
      'exits_view', 'exits_create',
      'inventory_view', 'inventory_edit',
      'reports_view', 'reports_export',
      'damaged_view', 'damaged_create',
      'barcode_view', 'barcode_create',
      'templates_view',
      'tracking_view'
    ],
    isActive: true
  },
  {
    id: 'employee',
    name: 'موظف المخزن',
    description: 'عمليات أساسية للمخزن',
    permissions: [
      'entries_view', 'entries_create',
      'exits_view', 'exits_create',
      'inventory_view',
      'damaged_view',
      'barcode_view',
      'templates_view',
      'tracking_view'
    ],
    isActive: true
  },
  {
    id: 'viewer',
    name: 'مشاهد فقط',
    description: 'عرض البيانات فقط',
    permissions: [
      'entries_view',
      'exits_view',
      'inventory_view',
      'reports_view',
      'damaged_view',
      'barcode_view',
      'templates_view',
      'tracking_view'
    ],
    isActive: true
  }
];

export default function AdvancedUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isPermissionsOpen, setIsPermissionsOpen] = useState(false);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    fullName: '',
    phone: '',
    role: 'employee' as 'admin' | 'manager' | 'supervisor' | 'employee' | 'viewer',
    department: '',
    password: '',
    confirmPassword: '',
    twoFactorEnabled: false,
    notes: '',
  });
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  useEffect(() => {
    loadUsers();
    loadActivities();
  }, []);

  const loadUsers = () => {
    const saved = window.localStorage.getItem('advanced_users');
    if (saved) {
      setUsers(JSON.parse(saved));
    } else {
      // Create default admin user
      const defaultAdmin: User = {
        id: 'admin-1',
        username: 'admin',
        email: 'admin@warehouse.com',
        fullName: 'مدير النظام',
        phone: '0500000000',
        role: 'admin',
        status: 'active',
        department: 'التقنية',
        permissions: PERMISSIONS.map(p => p.id),
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        createdBy: 'system',
        twoFactorEnabled: false,
        loginAttempts: 0,
        notes: 'مدير النظام الافتراضي'
      };
      setUsers([defaultAdmin]);
      window.localStorage.setItem('advanced_users', JSON.stringify([defaultAdmin]));
    }
  };

  const loadActivities = () => {
    const saved = window.localStorage.getItem('user_activities');
    if (saved) {
      setActivities(JSON.parse(saved));
    }
  };

  const saveUser = () => {
    if (!formData.username || !formData.email || !formData.fullName || !formData.department) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال جميع البيانات المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast({
        title: 'خطأ',
        description: 'كلمة المرور وتأكيد كلمة المرور غير متطابقين',
        variant: 'destructive',
      });
      return;
    }

    const role = ROLES.find(r => r.id === formData.role);
    const permissions = role ? role.permissions : [];

    const user: User = {
      id: editingUser?.id || Date.now().toString(),
      username: formData.username,
      email: formData.email,
      fullName: formData.fullName,
      phone: formData.phone,
      role: formData.role,
      status: 'active',
      department: formData.department,
      permissions: permissions,
      lastLogin: undefined,
      createdAt: editingUser?.createdAt || new Date().toISOString(),
      createdBy: 'current_user',
      twoFactorEnabled: formData.twoFactorEnabled,
      loginAttempts: 0,
      notes: formData.notes,
    };

    if (editingUser) {
      setUsers(users.map(u => u.id === editingUser.id ? user : u));
      activityLogService.log('update', 'المستخدمين', user.id, `تعديل المستخدم: ${user.fullName} - الدور: ${user.role}`);
      toast({
        title: 'تم التحديث',
        description: 'تم تحديث بيانات المستخدم بنجاح',
        variant: 'success',
      });
    } else {
      setUsers([...users, user]);
      activityLogService.log('create', 'المستخدمين', user.id, `إنشاء مستخدم: ${user.fullName} - الدور: ${user.role}`);
      logActivity(user.id, 'create', `تم إنشاء مستخدم جديد ${user.fullName}`);
      toast({
        title: 'تم الإنشاء',
        description: 'تم إنشاء المستخدم بنجاح',
        variant: 'success',
      });
    }

    window.localStorage.setItem('advanced_users', JSON.stringify([...users, user]));
    resetForm();
    setIsCreateOpen(false);
    setIsEditOpen(false);
  };

  const resetForm = () => {
    setFormData({
      username: '',
      email: '',
      fullName: '',
      phone: '',
      role: 'employee',
      department: '',
      password: '',
      confirmPassword: '',
      twoFactorEnabled: false,
      notes: '',
    });
    setEditingUser(null);
  };

  const deleteUser = (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
      const user = users.find(u => u.id === id);
      const updated = users.filter(u => u.id !== id);
      setUsers(updated);
      window.localStorage.setItem('advanced_users', JSON.stringify(updated));
      
      if (user) {
        activityLogService.log('delete', 'المستخدمين', id, `حذف المستخدم: ${user.fullName}`);
      }
      
      toast({
        title: 'تم الحذف',
        description: 'تم حذف المستخدم بنجاح',
        variant: 'success',
      });
    }
  };

  const toggleUserStatus = (id: string) => {
    const user = users.find(u => u.id === id);
    if (!user) return;

    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    const updated = users.map(u => 
      u.id === id ? { ...u, status: newStatus as 'active' | 'inactive' } : u
    );
    setUsers(updated);
    window.localStorage.setItem('advanced_users', JSON.stringify(updated));
    
    activityLogService.log('update', 'المستخدمين', id, `تغيير حالة المستخدم: ${user.fullName} إلى ${newStatus === 'active' ? 'نشط' : 'غير نشط'}`);
    
    logActivity(id, 'status_change', `تم تغيير حالة المستخدم ${user.fullName} إلى ${newStatus === 'active' ? 'نشط' : 'غير نشط'}`);
    
    toast({
      title: 'تم التحديث',
      description: `تم تغيير حالة المستخدم إلى ${newStatus === 'active' ? 'نشط' : 'غير نشط'}`,
      variant: 'success',
    });
  };

  const resetPassword = (id: string) => {
    const user = users.find(u => u.id === id);
    if (!user) return;

    const newPassword = Math.random().toString(36).slice(-8);
    
    if (confirm(`هل تريد إعادة تعيين كلمة المرور للمستخدم ${user.fullName}؟\nكلمة المرور الجديدة: ${newPassword}`)) {
      logActivity(id, 'password_reset', `تم إعادة تعيين كلمة المرور للمستخدم ${user.fullName}`);
      
      toast({
        title: 'تم إعادة التعيين',
        description: `كلمة المرور الجديدة: ${newPassword}`,
        variant: 'success',
        duration: 10000,
      });
    }
  };

  const logActivity = (userId: string, action: string, details: string) => {
    const activity: UserActivity = {
      id: Date.now().toString(),
      userId,
      action,
      details,
      timestamp: new Date().toISOString(),
      ipAddress: '127.0.0.1',
      userAgent: navigator.userAgent,
    };
    
    const updated = [activity, ...activities];
    setActivities(updated);
    window.localStorage.setItem('user_activities', JSON.stringify(updated));
  };

  const openPermissionsDialog = (user: User) => {
    setSelectedUser(user);
    setSelectedPermissions(user.permissions);
    setIsPermissionsOpen(true);
  };

  const savePermissions = () => {
    if (!selectedUser) return;

    const updated = users.map(u => 
      u.id === selectedUser.id ? { ...u, permissions: selectedPermissions } : u
    );
    setUsers(updated);
    window.localStorage.setItem('advanced_users', JSON.stringify(updated));
    
    logActivity(selectedUser.id, 'permissions_update', `تم تحديث صلاحيات المستخدم ${selectedUser.fullName}`);
    
    toast({
      title: 'تم التحديث',
      description: 'تم تحديث صلاحيات المستخدم بنجاح',
      variant: 'success',
    });
    
    setIsPermissionsOpen(false);
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || user.status === statusFilter;
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesDepartment = departmentFilter === 'all' || user.department === departmentFilter;
    return matchesSearch && matchesStatus && matchesRole && matchesDepartment;
  });

  const getUserActivities = (userId: string) => {
    return activities.filter(activity => activity.userId === userId).slice(0, 10);
  };

  const exportUsers = () => {
    const headers = ['اسم المستخدم', 'البريد الإلكتروني', 'الاسم الكامل', 'الدور', 'القسم', 'الحالة', 'تاريخ الإنشاء'];
    
    const rows = filteredUsers.map(user => [
      user.username || '',
      user.email || '',
      user.fullName || '',
      ROLES.find(r => r.id === user.role)?.name || user.role,
      user.department || '',
      user.status === 'active' ? 'نشط' : user.status === 'inactive' ? 'غير نشط' : 'موقوف',
      new Date(user.createdAt).toLocaleDateString('ar-SA')
    ]);

    exportToCSV({
      filename: `المستخدمين_${new Date().toISOString().split('T')[0]}.csv`,
      headers,
      data: rows,
      delimiter: ';'
    });

    activityLogService.log('export', 'المستخدمين', 'all', `تصدير المستخدمين إلى CSV - عدد المستخدمين: ${filteredUsers.length}`);

    toast({
      title: 'تم التصدير',
      description: 'تم تصدير قائمة المستخدمين بنجاح',
      variant: 'success',
    });
  };

  const handlePrint = () => {
    printUsers(filteredUsers);
    activityLogService.log('print', 'المستخدمين', 'all', `طباعة تقرير المستخدمين - عدد المستخدمين: ${filteredUsers.length}`);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">نشط</Badge>;
      case 'inactive':
        return <Badge className="bg-slate-100 text-slate-800">غير نشط</Badge>;
      case 'suspended':
        return <Badge className="bg-red-100 text-red-800">موقوف</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getRoleBadge = (roleId: string) => {
    const role = ROLES.find(r => r.id === roleId);
    return role ? (
      <Badge variant="outline">{role.name}</Badge>
    ) : (
      <Badge variant="secondary">{roleId}</Badge>
    );
  };

  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.status === 'active').length;
  const inactiveUsers = users.filter(u => u.status === 'inactive').length;
  const suspendedUsers = users.filter(u => u.status === 'suspended').length;
  const twoFactorUsers = users.filter(u => u.twoFactorEnabled).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">إدارة المستخدمين المتقدمة</h1>
          <p className="text-slate-500">إدارة المستخدمين والصلاحيات والأنشطة</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={exportUsers}
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            تصدير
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
            onClick={() => {
              resetForm();
              setIsCreateOpen(true);
            }}
            className="gap-2"
          >
            <UserPlus className="h-4 w-4" />
            مستخدم جديد
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">إجمالي المستخدمين</p>
                <p className="text-2xl font-bold text-slate-700">{totalUsers}</p>
              </div>
              <Users className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">نشطون</p>
                <p className="text-2xl font-bold text-green-700">{activeUsers}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">غير نشطين</p>
                <p className="text-2xl font-bold text-slate-700">{inactiveUsers}</p>
              </div>
              <XCircle className="h-8 w-8 text-slate-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">موقوفون</p>
                <p className="text-2xl font-bold text-red-700">{suspendedUsers}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 font-medium">مصادقة ثنائية</p>
                <p className="text-2xl font-bold text-blue-700">{twoFactorUsers}</p>
              </div>
              <Shield className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
          <Input
            placeholder="البحث عن مستخدم..."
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
            <SelectItem value="active">نشط</SelectItem>
            <SelectItem value="inactive">غير نشط</SelectItem>
            <SelectItem value="suspended">موقوف</SelectItem>
          </SelectContent>
        </Select>

        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="الدور" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الأدوار</SelectItem>
            {ROLES.map((role) => (
              <SelectItem key={role.id} value={role.id}>
                {role.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="القسم" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الأقسام</SelectItem>
            {DEPARTMENTS.map((dept) => (
              <SelectItem key={dept} value={dept}>
                {dept}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            قائمة المستخدمين
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المستخدم</TableHead>
                <TableHead>الدور</TableHead>
                <TableHead>القسم</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead>المصادقة</TableHead>
                <TableHead>آخر تسجيل</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{user.fullName}</p>
                      <p className="text-sm text-slate-500">{user.email}</p>
                    </div>
                  </TableCell>
                  <TableCell>{getRoleBadge(user.role)}</TableCell>
                  <TableCell>{user.department}</TableCell>
                  <TableCell>{getStatusBadge(user.status)}</TableCell>
                  <TableCell>
                    {user.twoFactorEnabled ? (
                      <Badge className="bg-blue-100 text-blue-800">مفعل</Badge>
                    ) : (
                      <Badge variant="secondary">غير مفعل</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" />
                      <span className="text-sm">
                        {user.lastLogin ? 
                          new Date(user.lastLogin).toLocaleDateString('ar-SA') : 
                          'لم يسجل دخول'
                        }
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingUser(user);
                          setFormData({
                            username: user.username,
                            email: user.email,
                            fullName: user.fullName,
                            phone: user.phone,
                            role: user.role,
                            department: user.department,
                            password: '',
                            confirmPassword: '',
                            twoFactorEnabled: user.twoFactorEnabled,
                            notes: user.notes,
                          });
                          setIsEditOpen(true);
                        }}
                        className="p-1"
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleUserStatus(user.id)}
                        className="p-1"
                      >
                        {user.status === 'active' ? (
                          <Lock className="h-3 w-3" />
                        ) : (
                          <Unlock className="h-3 w-3" />
                        )}
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => resetPassword(user.id)}
                        className="p-1"
                      >
                        <Key className="h-3 w-3" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openPermissionsDialog(user)}
                        className="p-1"
                      >
                        <Shield className="h-3 w-3" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteUser(user.id)}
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

      {/* Create/Edit User Dialog */}
      <Dialog open={isCreateOpen || isEditOpen} onOpenChange={(open) => {
        if (!open) {
          setIsCreateOpen(false);
          setIsEditOpen(false);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isEditOpen ? 'تعديل مستخدم' : 'مستخدم جديد'}
            </DialogTitle>
            <DialogDescription>
              {isEditOpen ? 'تعديل بيانات المستخدم الحالي' : 'إضافة مستخدم جديد إلى النظام'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">الاسم الكامل *</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="أدخل الاسم الكامل"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">اسم المستخدم *</Label>
                <Input
                  id="username"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="أدخل اسم المستخدم"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">البريد الإلكتروني *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="أدخل البريد الإلكتروني"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">رقم الهاتف</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="أدخل رقم الهاتف"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="role">الدور *</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) => setFormData({ ...formData, role: value as 'admin' | 'manager' | 'supervisor' | 'employee' | 'viewer' })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الدور" />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">القسم *</Label>
                <Select
                  value={formData.department}
                  onValueChange={(value) => setFormData({ ...formData, department: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر القسم" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {!isEditOpen && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">كلمة المرور *</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="أدخل كلمة المرور"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">تأكيد كلمة المرور *</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="أعد إدخال كلمة المرور"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes">ملاحظات</Label>
              <Input
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="ملاحظات إضافية..."
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="twoFactorEnabled"
                checked={formData.twoFactorEnabled}
                onChange={(e) => setFormData({ ...formData, twoFactorEnabled: e.target.checked })}
                className="w-4 h-4"
              />
              <Label htmlFor="twoFactorEnabled" className="cursor-pointer">
                تفعيل المصادقة الثنائية (2FA)
              </Label>
            </div>
          </div>

          <DialogFooter className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsCreateOpen(false);
                setIsEditOpen(false);
                resetForm();
              }}
              className="gap-2"
            >
              إلغاء
            </Button>
            <Button onClick={saveUser} className="gap-2">
              {isEditOpen ? 'تحديث' : 'حفظ'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permissions Dialog */}
      <Dialog open={isPermissionsOpen} onOpenChange={setIsPermissionsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>إدارة الصلاحيات</DialogTitle>
            <DialogDescription>
              تعديل صلاحيات المستخدم: {selectedUser?.fullName}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {Object.entries(
              PERMISSIONS.reduce((acc, permission) => {
                if (!acc[permission.category]) {
                  acc[permission.category] = [];
                }
                acc[permission.category].push(permission);
                return acc;
              }, {} as Record<string, Permission[]>)
            ).map(([category, categoryPermissions]) => (
              <div key={category}>
                <h3 className="font-semibold text-lg mb-3">{category}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {categoryPermissions.map((permission) => (
                    <div key={permission.id} className="flex items-center space-x-2 space-x-reverse">
                      <Checkbox
                        id={permission.id}
                        checked={selectedPermissions.includes(permission.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedPermissions([...selectedPermissions, permission.id]);
                          } else {
                            setSelectedPermissions(selectedPermissions.filter(p => p !== permission.id));
                          }
                        }}
                      />
                      <Label htmlFor={permission.id} className="cursor-pointer">
                        {permission.name}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <DialogFooter className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setIsPermissionsOpen(false)}
            >
              إلغاء
            </Button>
            <Button onClick={savePermissions}>
              حفظ الصلاحيات
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
