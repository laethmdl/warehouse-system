'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import {
  LayoutDashboard,
  Package,
  PackageOpen,
  History,
  FileText,
  Users,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  Sun,
  Moon,
  ClipboardList,
  PackageSearch,
  Bell,
  QrCode,
  Archive,
  Activity,
  AlertTriangle,
  Database,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Permission } from '@/contexts/AuthContext';
import { NotificationsDropdown } from '@/components/ui/notifications-dropdown';

interface MenuItem {
  path: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission: Permission | null;
}

const menuItems: MenuItem[] = [
  { path: '/', label: 'الصفحة الرئيسية', icon: LayoutDashboard, permission: null },
  { path: '/entries', label: 'الإدخال المخزني', icon: Package, permission: 'manage_entries' },
  { path: '/exits', label: 'الإخراج المخزني', icon: PackageOpen, permission: 'manage_exits' },
  { path: '/movements', label: 'سجل الحركات', icon: History, permission: 'view_reports' },
  { path: '/inventory', label: 'الجرد', icon: PackageSearch, permission: 'view_reports' },
  { path: '/inventory-alerts', label: 'تنبيهات المخزون', icon: Bell, permission: 'view_reports' },
  { path: '/barcode', label: 'الباركود و QR', icon: QrCode, permission: 'manage_entries' },
  { path: '/templates', label: 'قوالب الإدخال', icon: Archive, permission: 'manage_entries' },
  { path: '/material-tracking', label: 'تتبع المواد', icon: Activity, permission: 'view_reports' },
  { path: '/damaged-materials', label: 'المواد التالفة', icon: AlertTriangle, permission: 'manage_entries' },
  { path: '/advanced-users', label: 'المستخدمين المتقدم', icon: Users, permission: 'manage_users' },
  { path: '/backup-system', label: 'النسخ الاحتياطي', icon: Database, permission: 'manage_users' },
  { path: '/reports', label: 'التقارير', icon: FileText, permission: 'view_reports' },
  { path: '/audit-log', label: 'سجل العمليات', icon: ClipboardList, permission: 'view_reports' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout, hasPermission } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const filteredMenuItems = menuItems.filter(
    (item) => !item.permission || hasPermission(item.permission)
  );

  const isActive = (path: string) => pathname === path;

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 right-0 left-0 z-40 h-16 flex items-center justify-between px-4"
           style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #152a45 100%)' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <Package className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">نظام المخازن</h1>
            <p className="text-xs text-white/70">إدارة المستودعات</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-white hover:bg-white/10"
        >
          {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </Button>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 right-0 h-full w-72 z-50
          transform transition-transform duration-300 ease-in-out
          ${mobileMenuOpen ? 'translate-x-0' : 'translate-x-full'}
          lg:translate-x-0 lg:static
          lg:h-screen
          flex flex-col
        `}
        style={{ background: 'linear-gradient(180deg, #1e3a5f 0%, #152a45 100%)' }}
      >
        {/* Logo Section */}
        <div className="p-6 border-b border-white/10">
          <div className="hidden lg:flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center shadow-lg">
              <Package className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">نظام المخازن</h1>
              <p className="text-xs text-white/60">إدارة المستودعات الذكية</p>
            </div>
          </div>
          <div className="flex lg:hidden items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <Package className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-lg font-bold text-white">نظام المخازن</h1>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(false)}
              className="text-white hover:bg-white/10"
            >
              <X className="h-6 w-6" />
            </Button>
          </div>
        </div>

        {/* User Card */}
        <div className="p-4">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#d4a574] to-[#b8935f] flex items-center justify-center text-white font-bold">
                {user?.name?.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-white text-sm">{user?.name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  <p className="text-xs text-white/70">
                    {user?.role === 'admin' ? 'مدير النظام' : 'أمين المخزن'}
                  </p>
                </div>
              </div>
              <NotificationsDropdown />
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 px-4 py-2 overflow-y-auto">
          <p className="text-xs font-medium text-white/40 uppercase tracking-wider mb-3 px-2">القائمة الرئيسية</p>
          <nav className="space-y-1">
            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group
                    ${active 
                      ? 'bg-white/15 text-white shadow-lg border-r-2 border-[#d4a574]' 
                      : 'text-white/70 hover:bg-white/10 hover:text-white'}
                  `}
                >
                  <div className={`
                    w-8 h-8 rounded-lg flex items-center justify-center transition-colors
                    ${active ? 'bg-[#d4a574]/20' : 'bg-white/5 group-hover:bg-white/10'}
                  `}>
                    <Icon className={`h-4 w-4 ${active ? 'text-[#d4a574]' : ''}`} />
                  </div>
                  <span className="font-medium text-sm">{item.label}</span>
                  {active && <ChevronLeft className="h-4 w-4 mr-auto text-[#d4a574]" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Theme Toggle & Logout */}
        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-all duration-200 group"
          >
            <div className="w-8 h-8 rounded-lg bg-white/5 group-hover:bg-white/10 flex items-center justify-center">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </div>
            <span className="font-medium text-sm">
              {theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
            </span>
          </button>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-all duration-200 group"
          >
            <div className="w-8 h-8 rounded-lg bg-white/5 group-hover:bg-white/10 flex items-center justify-center">
              <LogOut className="h-4 w-4" />
            </div>
            <span className="font-medium text-sm">تسجيل الخروج</span>
          </button>
        </div>
      </aside>
    </>
  );
}
