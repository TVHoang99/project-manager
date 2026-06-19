'use client';

import * as React from 'react';
import Link from 'next/link';
import { Plus, FolderKanban, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { useProjectStore } from '@/stores/projectStore';
import { useAuthStore } from '@/stores/authStore';
import { useTranslations } from 'next-intl';

export default function DashboardPage() {
  const t = useTranslations();
  const { user } = useAuthStore();
  const { projects, fetchProjects, stats, fetchDashboardStats, isLoading } = useProjectStore();

  React.useEffect(() => {
    fetchProjects();
    fetchDashboardStats();
  }, [fetchProjects, fetchDashboardStats]);

  const totalProjects = projects.length;
  const recentProjects = projects.slice(0, 6);

  return (
    <div className="flex h-full flex-col">
      <Header title={t('nav.dashboard')} />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t('dashboard.welcome', {name: user?.name?.split(' ')[0] || ''})}
          </h2>
          <p className="text-gray-500 dark:text-gray-400">{t('dashboard.whatsHappening')}</p>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border bg-white p-6 shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/50">
                <FolderKanban className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalProjects}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.totalProjects')}</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-white p-6 shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/50">
                <Clock className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats !== null ? stats.inProgress : '--'}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.tasksInProgress')}</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-white p-6 shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/50">
                <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats !== null ? stats.completed : '--'}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.completedTasks')}</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-white p-6 shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/50">
                <AlertCircle className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats !== null ? stats.overdue : '--'}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.overdueTasks')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{t('dashboard.recentProjects')}</h3>
          <Link href="/projects">
            <Button variant="outline" size="sm" className="dark:bg-gray-700 dark:text-white dark:border-gray-600">
              {t('common.viewAll')}
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-48 animate-pulse rounded-lg border bg-gray-100 dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg"
              />
            ))}
          </div>
        ) : recentProjects.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-600">
            <FolderKanban className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
            <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">{t('dashboard.noProjects')}</h3>
            <p className="mt-2 text-gray-500 dark:text-gray-400">{t('dashboard.getStartedHint')}</p>
            <Link href="/projects">
              <Button className="mt-4">
                <Plus className="mr-2 h-4 w-4" />
                {t('dashboard.createProject')}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentProjects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="group rounded-lg border bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: project.color }}
                  />
                  <h4 className="font-medium text-gray-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                    {project.name}
                  </h4>
                </div>
                {project.description && (
                  <p className="mb-4 text-sm text-gray-500 line-clamp-2 dark:text-gray-400">
                    {project.description}
                  </p>
                )}
                <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                  <span>{t('projects.tasks', {count: project._count?.tasks || 0})}</span>
                  <div className="flex -space-x-2">
                    {project.memberships?.slice(0, 3).map((m) => (
                      <div
                        key={m.id}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-medium text-indigo-600 ring-2 ring-white dark:bg-indigo-900 dark:text-indigo-300 dark:ring-gray-800"
                      >
                        {m.user.name.charAt(0).toUpperCase()}
                      </div>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
