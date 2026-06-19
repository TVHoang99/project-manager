'use client';

import * as React from 'react';
import { Search, Trash2, ExternalLink } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useAdminStore } from '@/stores/adminStore';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function AdminProjectsPage() {
  const t = useTranslations();
  const { user } = useAuthStore();
  const { projects, fetchProjects, deleteProject, isLoading } = useAdminStore();
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const [deleteTarget, setDeleteTarget] = React.useState<{ id: string; name: string } | null>(null);

  React.useEffect(() => {
    if (user?.role !== 'ADMIN') { router.push('/dashboard'); return; }
    fetchProjects();
  }, [user, fetchProjects, router]);

  const handleDelete = async (projectId: string, projectName: string) => {
    setDeleteTarget({ id: projectId, name: projectName });
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      await deleteProject(deleteTarget.id);
      setDeleteTarget(null);
    }
  };

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) || p.owner?.name.toLowerCase().includes(search.toLowerCase())
  );

  if (user?.role !== 'ADMIN') return null;

  return (
    <div className="flex h-full flex-col">
      <Header title={t('nav.manageProjects')} />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border bg-white shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                {[t('table.project'), t('table.owner'), t('table.members'), t('table.tasks'), t('table.created'), t('common.actions')].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">{t('common.loading')}</td></tr>
              ) : filteredProjects.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">{t('common.noData')}</td></tr>
              ) : filteredProjects.map((project, index) => (
                <tr key={project.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${index % 2 === 0 ? 'dark:bg-gray-800' : 'dark:bg-[#263040]'}`}>
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-4 w-4 rounded-full" style={{ backgroundColor: project.color }} />
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{project.name}</p>
                        {project.description && <p className="text-xs text-gray-500 line-clamp-1 dark:text-gray-400">{project.description}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{project.owner?.name}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{project._count?.memberships || 0}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{project._count?.tasks || 0}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{format(new Date(project.createdAt), 'MMM d, yyyy')}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {project.isMember && (
                        <Link href={`/projects/${project.id}`}>
                          <Button variant="ghost" size="icon" className="h-8 w-8"><ExternalLink className="h-4 w-4" /></Button>
                        </Link>
                      )}
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:text-red-700" onClick={() => handleDelete(project.id, project.name)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title={t('common.delete')}
        description={t('common.confirm')}
        onConfirm={confirmDelete}
        confirmText={t('common.delete')}
        variant="destructive"
      />
    </div>
  );
}
