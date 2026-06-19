'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FolderKanban, Settings, Plus, ChevronLeft, ChevronRight, Shield, Users, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProjectStore } from '@/stores/projectStore';
import { useAuthStore } from '@/stores/authStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTranslations } from 'next-intl';

export function Sidebar() {
  const t = useTranslations();
  const [collapsed, setCollapsed] = React.useState(false);
  const pathname = usePathname();
  const { projects, fetchProjects } = useProjectStore();
  const { user, logout } = useAuthStore();

  React.useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return (
    <aside
      className={`flex h-screen flex-shrink-0 flex-col border-r bg-white shadow-md transition-all duration-300 dark:bg-gray-900 dark:border-gray-800 dark:shadow-lg ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="flex h-16 items-center justify-between border-b px-4 dark:border-gray-800">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <span className="text-sm font-bold text-white">A</span>
            </div>
            <span className="text-lg font-semibold dark:text-white">Asana Clone</span>
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="h-8 w-8 dark:text-gray-300"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <nav className="flex-1 space-y-1 p-2">
        {[
          { name: t('nav.dashboard'), href: '/dashboard', icon: LayoutDashboard },
          { name: t('nav.projects'), href: '/projects', icon: FolderKanban },
          { name: t('nav.settings'), href: '/settings', icon: Settings },
        ].map((item) => {
          const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                  : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
              }`}
              title={collapsed ? item.name : undefined}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span>{item.name}</span>}
            </Link>
          );
        })}

        {user?.role === 'ADMIN' && (
          <>
            {!collapsed && (
              <div className="pt-4 pb-2">
                <div className="px-3 py-2">
                  <span className="text-xs font-semibold uppercase text-purple-600 dark:text-purple-400">{t('nav.admin')}</span>
                </div>
              </div>
            )}
            {[{ name: t('nav.adminPanel'), href: '/admin', icon: Shield },
              { name: t('nav.manageUsers'), href: '/admin/users', icon: Users },
              { name: t('nav.manageProjects'), href: '/admin/projects', icon: FolderKanban },
            ].map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                      : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                  }`}
                  title={collapsed ? item.name : undefined}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" />
                  {!collapsed && <span>{item.name}</span>}
                </Link>
              );
            })}
          </>
        )}

        {!collapsed && (
          <div className="pt-4">
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">{t('nav.projects')}</span>
              <Button variant="ghost" size="icon" className="h-6 w-6 dark:text-gray-400">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-1">
              {projects.slice(0, 5).map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    pathname === `/projects/${project.id}`
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                      : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                  }`}
                >
                  <div
                    className="h-3 w-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: project.color }}
                  />
                  <span className="truncate">{project.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>

      {!collapsed && user && (
        <div className="border-t p-4 dark:border-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user.avatar || undefined} />
                <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="flex-1 truncate">
                <p className="text-sm font-medium dark:text-white">{user.name}</p>
                <p className="text-xs text-gray-500 truncate dark:text-gray-400">{user.email}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
              onClick={logout}
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </aside>
  );
}
