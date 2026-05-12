'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '@/types';
import { login as loginUser, logout as logoutUser, getCurrentUser, initializeStorage } from '@/lib/data-store';
import { addAuditLog } from '@/lib/audit-log';

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
  hasPermission: (permission: Permission) => boolean;
}

export type Permission = 
  | 'manage_users'
  | 'manage_entries'
  | 'manage_exits'
  | 'edit_documents'
  | 'print_reports'
  | 'view_reports'
  | 'delete_documents';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    'manage_users',
    'manage_entries',
    'manage_exits',
    'edit_documents',
    'print_reports',
    'view_reports',
    'delete_documents',
  ],
  warehouse_keeper: [
    'manage_entries',
    'manage_exits',
    'edit_documents',
    'print_reports',
    'view_reports',
  ],
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    initializeStorage();
    const currentUser = getCurrentUser();
    setUser(currentUser);
    setMounted(true);
  }, []);

  const login = (username: string, password: string): boolean => {
    const user = loginUser(username, password);
    if (user) {
      setUser(user);
      // Add audit log for login
      addAuditLog(
        'login',
        'user',
        user.id,
        user.id,
        user.username,
        user.name,
        `تسجيل دخول: ${user.name} (${user.role === 'admin' ? 'مدير' : 'أمين مخزن'})`
      );
      return true;
    }
    return false;
  };

  const logout = () => {
    // Add audit log for logout before clearing user
    if (user) {
      addAuditLog(
        'logout',
        'user',
        user.id,
        user.id,
        user.username,
        user.name,
        `تسجيل خروج: ${user.name}`
      );
    }
    logoutUser();
    setUser(null);
  };

  const hasPermission = (permission: Permission): boolean => {
    if (!user) return false;
    return ROLE_PERMISSIONS[user.role].includes(permission);
  };

  if (!mounted) {
    return null;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
