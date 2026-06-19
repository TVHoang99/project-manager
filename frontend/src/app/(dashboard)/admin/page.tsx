'use client';

import * as React from 'react';
import { Users, FolderKanban, CheckSquare, Shield, TrendingUp, Activity } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { useAdminStore } from '@/stores/adminStore';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

export default function AdminDashboardPage() {
  const t = useTranslations();
  const { user } = useAuthStore();
  const { stats, fetchStats, isLoading } = useAdminStore();
  const router = useRouter();

  React.useEffect(() => {
    if (user?.role !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }
    fetchStats();
  }, [user, fetchStats, router]);

  if (user?.role !== 'ADMIN') {
    return null;
  }

  const statCards = [
    { title: t('admin.totalUsers'), value: stats?.totalUsers || 0, icon: Users, color: 'bg-blue-100', iconColor: 'text-blue-600' },
    { title: t('admin.activeUsers'), value: stats?.activeUsers || 0, icon: Activity, color: 'bg-green-100', iconColor: 'text-green-600' },
    { title: t('admin.totalProjects'), value: stats?.totalProjects || 0, icon: FolderKanban, color: 'bg-purple-100', iconColor: 'text-purple-600' },
    { title: t('admin.totalTasks'), value: stats?.totalTasks || 0, icon: CheckSquare, color: 'bg-orange-100', iconColor: 'text-orange-600' },
  ];

  return (
    <div className="flex h-full flex-col">
      <Header title={t('nav.adminPanel')} />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{t('admin.panel')}</h2>
          <p className="text-gray-500 dark:text-gray-400">{t('admin.manageHint')}</p>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <div key={stat.title} className="rounded-lg border bg-white p-6 shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
              <div className="flex items-center gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${stat.color}`}>
                  <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{isLoading ? '--' : stat.value}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.title}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-lg border bg-white p-6 shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold dark:text-gray-100">{t('admin.recentUsers')}</h3>
              <button onClick={() => router.push('/admin/users')} className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
                {t('common.viewAll')}
              </button>
            </div>
            <div className="space-y-3">
              {stats?.recentUsers?.map((user: any) => (
                <div key={user.id} className="flex items-center justify-between rounded-lg bg-gray-50 p-3 dark:bg-gray-700/50">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-600 dark:bg-indigo-900 dark:text-indigo-300">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{user.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {user.role === 'ADMIN' && (
                      <span className="rounded-full bg-purple-100 px-2 py-1 text-xs font-medium text-purple-700">Admin</span>
                    )}
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {user.isActive ? t('user.active') : t('user.inactive')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border bg-white p-6 shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold dark:text-gray-100">{t('admin.quickActions')}</h3>
            </div>
            <div className="space-y-3">
              <button onClick={() => router.push('/admin/users')} className="flex w-full items-center gap-3 rounded-lg border p-4 text-left transition-colors hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/50">
                  <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">{t('nav.manageUsers')}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('admin.manageUsersHint')}</p>
                </div>
              </button>
              <button onClick={() => router.push('/admin/projects')} className="flex w-full items-center gap-3 rounded-lg border p-4 text-left transition-colors hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/50">
                  <FolderKanban className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">{t('nav.manageProjects')}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('admin.manageProjectsHint')}</p>
                </div>
              </button>
              <button onClick={() => router.push('/admin/users')} className="flex w-full items-center gap-3 rounded-lg border p-4 text-left transition-colors hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700/50">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/50">
                  <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">{t('admin.rolesPermissions')}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('admin.rolesHint')}</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
