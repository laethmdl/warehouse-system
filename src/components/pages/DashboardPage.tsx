'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  Package, 
  PackageOpen, 
  ArrowDownLeft, 
  ArrowUpRight,
  Search,
  TrendingUp,
  TrendingDown,
  FileText,
  Activity,
  Calendar,
  Box,
  BarChart3,
  PieChart
} from 'lucide-react';
import { getDashboardStats, getAllMovements } from '@/lib/data-store';
import { Movement } from '@/types';
import { DashboardStats } from '@/types';
import { formatDate } from '@/lib/utils';
import { Breadcrumb } from '@/components/ui/breadcrumb';

// Chart.js imports
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  ChartTooltip,
  Legend
);

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalEntries: 0,
    totalExits: 0,
    recentMovements: [],
    materialsIn: [],
    materialsOut: [],
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Movement[]>([]);

  useEffect(() => {
    setStats(getDashboardStats());
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      const movements = getAllMovements();
      const filtered = movements.filter(
        (m) =>
          m.materialName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.documentNumber.includes(searchQuery) ||
          m.party.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setSearchResults(filtered.slice(0, 10));
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  // Chart data
  const entryExitData = {
    labels: ['الإدخالات', 'الإخراجات'],
    datasets: [{
      data: [stats.totalEntries, stats.totalExits],
      backgroundColor: ['#10b981', '#f59e0b'],
      borderColor: ['#059669', '#d97706'],
      borderWidth: 2,
    }],
  };

  const materialsInData = {
    labels: stats.materialsIn.map(m => m.name),
    datasets: [{
      label: 'الكمية',
      data: stats.materialsIn.map(m => m.quantity),
      backgroundColor: 'rgba(16, 185, 129, 0.8)',
      borderColor: '#059669',
      borderWidth: 1,
      borderRadius: 6,
    }],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom' as const,
      },
    },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="page-header">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <Activity className="h-8 w-8 text-[#d4a574]" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">نظام إدارة المخازن</h1>
            <p className="text-white/80 mt-1 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              نظرة عامة على حركة المخزن والمستودعات
            </p>
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <Breadcrumb items={[]} />

      {/* Search */}
      <div className="card p-6" style={{ background: 'linear-gradient(135deg, #d1fae5 0%, #ecfdf5 100%)', borderColor: '#10b981' }}>
        <div className="relative">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5" style={{ color: '#059669' }} />
          <input
            type="text"
            placeholder="البحث السريع: رقم المستند، اسم المادة، الجهة..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pr-12"
            style={{ background: 'white' }}
          />
        </div>

        {searchResults.length > 0 && (
          <div className="table-container mt-4">
            <table className="table">
              <thead>
                <tr>
                  <th>النوع</th>
                  <th>رقم المستند</th>
                  <th>التاريخ</th>
                  <th>الجهة</th>
                  <th>المادة</th>
                  <th>الكمية</th>
                </tr>
              </thead>
              <tbody>
                {searchResults.map((result) => (
                  <tr key={result.id}>
                    <td>
                      <span className={`badge ${result.type === 'entry' ? 'badge-success' : 'badge-warning'}`}>
                        {result.type === 'entry' ? (
                          <ArrowDownLeft className="h-3 w-3" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3" />
                        )}
                        {result.type === 'entry' ? 'إدخال' : 'إخراج'}
                      </span>
                    </td>
                    <td className="font-medium">{result.documentNumber}</td>
                    <td>{formatDate(result.date)}</td>
                    <td>{result.party}</td>
                    <td>{result.materialName}</td>
                    <td>{result.quantity} {result.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 stagger-children">
        <div className="stat-card flex items-center gap-4">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="stat-value" style={{ color: '#059669' }}>{stats.totalEntries}</p>
            <p className="stat-label">مستندات الإدخال</p>
          </div>
        </div>

        <div className="stat-card flex items-center gap-4">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
            <PackageOpen className="h-6 w-6" />
          </div>
          <div>
            <p className="stat-value" style={{ color: '#d97706' }}>{stats.totalExits}</p>
            <p className="stat-label">مستندات الإخراج</p>
          </div>
        </div>

        <div className="stat-card flex items-center gap-4">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <p className="stat-value" style={{ color: '#2563eb' }}>
              {stats.materialsIn.reduce((sum, m) => sum + m.quantity, 0).toLocaleString()}
            </p>
            <p className="stat-label">إجمالي المواد المدخلة</p>
          </div>
        </div>

        <div className="stat-card flex items-center gap-4">
          <div className="stat-icon" style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}>
            <TrendingDown className="h-6 w-6" />
          </div>
          <div>
            <p className="stat-value" style={{ color: '#dc2626' }}>
              {stats.materialsOut.reduce((sum, m) => sum + m.quantity, 0).toLocaleString()}
            </p>
            <p className="stat-label">إجمالي المواد المصروفة</p>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Materials In */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#e2e8f0]">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}>
              <Package className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">أكثر المواد المدخلة</h3>
              <p className="text-sm" style={{ color: '#64748b' }}>المواد الأكثر تداولاً في عمليات الإدخال</p>
            </div>
          </div>
          {stats.materialsIn.length > 0 ? (
            <div className="space-y-4">
              {stats.materialsIn.map((material, index) => (
                <div key={material.name} className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                        style={{ background: index < 3 ? 'linear-gradient(135deg, #059669 0%, #047857 100%)' : '#94a3b8' }}>
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex justify-between mb-2">
                      <span className="font-medium">{material.name}</span>
                      <span className="font-bold" style={{ color: '#059669' }}>{material.quantity.toLocaleString()}</span>
                    </div>
                    <div className="w-full rounded-full h-2.5 overflow-hidden" style={{ background: '#f1f5f9' }}>
                      <div className="h-full rounded-full transition-all duration-500"
                           style={{
                             width: `${(material.quantity / stats.materialsIn[0].quantity) * 100}%`,
                             background: 'linear-gradient(90deg, #10b981 0%, #059669 100%)'
                           }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Box className="h-12 w-12 mx-auto mb-3" style={{ color: '#94a3b8' }} />
              <p style={{ color: '#64748b' }}>لا توجد بيانات</p>
            </div>
          )}
        </div>

        {/* Top Materials Out */}
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#e2e8f0]">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' }}>
              <PackageOpen className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">أكثر المواد المصروفة</h3>
              <p className="text-sm" style={{ color: '#64748b' }}>المواد الأكثر تداولاً في عمليات الإخراج</p>
            </div>
          </div>
          {stats.materialsOut.length > 0 ? (
            <div className="space-y-4">
              {stats.materialsOut.map((material, index) => (
                <div key={material.name} className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                        style={{ background: index < 3 ? 'linear-gradient(135deg, #d97706 0%, #b45309 100%)' : '#94a3b8' }}>
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex justify-between mb-2">
                      <span className="font-medium">{material.name}</span>
                      <span className="font-bold" style={{ color: '#d97706' }}>{material.quantity.toLocaleString()}</span>
                    </div>
                    <div className="w-full rounded-full h-2.5 overflow-hidden" style={{ background: '#f1f5f9' }}>
                      <div className="h-full rounded-full transition-all duration-500"
                           style={{
                             width: `${(material.quantity / stats.materialsOut[0].quantity) * 100}%`,
                             background: 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)'
                           }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Box className="h-12 w-12 mx-auto mb-3" style={{ color: '#94a3b8' }} />
              <p style={{ color: '#64748b' }}>لا توجد بيانات</p>
            </div>
          )}
        </div>
      </div>

      {/* Charts Section */}
      {(stats.totalEntries > 0 || stats.totalExits > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' }}>
                <PieChart className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-lg">توزيع العمليات</h3>
                <p className="text-sm" style={{ color: '#64748b' }}>نسبة الإدخالات إلى الإخراجات</p>
              </div>
            </div>
            <div className="h-64">
              <Doughnut data={entryExitData} options={chartOptions} />
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)' }}>
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-lg">المواد المدخلة</h3>
                <p className="text-sm" style={{ color: '#64748b' }}>كميات المواد المدخلة</p>
              </div>
            </div>
            <div className="h-64">
              {stats.materialsIn.length > 0 ? (
                <Bar data={materialsInData} options={chartOptions} />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p style={{ color: '#94a3b8' }}>لا توجد بيانات كافية</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recent Movements */}
      <div className="card animate-fade-in">
        <div className="p-6 border-b border-[#e2e8f0]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #152a45 100%)' }}>
              <FileText className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">آخر الحركات</h3>
              <p className="text-sm" style={{ color: '#64748b' }}>آخر 10 عمليات في المخزن</p>
            </div>
          </div>
        </div>
        <div className="p-6">
          {stats.recentMovements.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>النوع</th>
                    <th>رقم المستند</th>
                    <th>التاريخ</th>
                    <th>الجهة</th>
                    <th>المادة</th>
                    <th>الكمية</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentMovements.map((movement) => (
                    <tr key={movement.id}>
                      <td>
                        <span className={`badge ${movement.type === 'entry' ? 'badge-success' : 'badge-warning'}`}>
                          {movement.type === 'entry' ? (
                            <ArrowDownLeft className="h-3 w-3" />
                          ) : (
                            <ArrowUpRight className="h-3 w-3" />
                          )}
                          {movement.type === 'entry' ? 'إدخال' : 'إخراج'}
                        </span>
                      </td>
                      <td className="font-medium">{movement.documentNumber}</td>
                      <td>{formatDate(movement.date)}</td>
                      <td>{movement.party}</td>
                      <td>{movement.materialName}</td>
                      <td>{movement.quantity} {movement.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-3" style={{ color: '#94a3b8' }} />
              <p style={{ color: '#64748b' }}>لا توجد حركات مسجلة</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
