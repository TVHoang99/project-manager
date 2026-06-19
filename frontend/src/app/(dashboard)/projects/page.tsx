'use client';

import * as React from 'react';
import Link from 'next/link';
import { Plus, FolderKanban } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import { useProjectStore } from '@/stores/projectStore';
import { useTranslations } from 'next-intl';

const colors = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
];

export default function ProjectsPage() {
  const t = useTranslations();
  const { projects, fetchProjects, createProject, isLoading } = useProjectStore();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [newProject, setNewProject] = React.useState({
    name: '',
    description: '',
    color: colors[0],
  });

  React.useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleCreateProject = async () => {
    if (newProject.name.trim()) {
      await createProject(newProject);
      setNewProject({ name: '', description: '', color: colors[0] });
      setIsDialogOpen(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <Header
        title={t('projects.title')}
        action={
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                {t('projects.newProject')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('projects.createNew')}</DialogTitle>
                <DialogDescription>
                  {t('projects.addNewHint')}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t('projects.projectName')}</label>
                  <Input
                    value={newProject.name}
                    onChange={(e) =>
                      setNewProject({ ...newProject, name: e.target.value })
                    }
                    placeholder="My Project"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t('projects.description')}</label>
                  <Input
                    value={newProject.description}
                    onChange={(e) =>
                      setNewProject({ ...newProject, description: e.target.value })
                    }
                    placeholder="Optional description"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{t('projects.color')}</label>
                  <div className="flex gap-2">
                    {colors.map((color) => (
                      <button
                        key={color}
                        className={`h-8 w-8 rounded-full ${
                          newProject.color === color
                            ? 'ring-2 ring-offset-2 ring-indigo-500'
                            : ''
                        }`}
                        style={{ backgroundColor: color }}
                        onClick={() => setNewProject({ ...newProject, color })}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  {t('common.cancel')}
                </Button>
                <Button onClick={handleCreateProject}>{t('common.create')}</Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-48 animate-pulse rounded-lg border bg-gray-100 dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-600">
            <FolderKanban className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" />
            <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">{t('dashboard.noProjects')}</h3>
            <p className="mt-2 text-gray-500 dark:text-gray-400">{t('dashboard.getStartedHint')}</p>
            <Button className="mt-4" onClick={() => setIsDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Project
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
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
                  <h4 className="font-medium text-gray-900 group-hover:text-indigo-600 dark:text-gray-100 dark:group-hover:text-indigo-400">
                    {project.name}
                  </h4>
                </div>
                {project.description && (
                  <p className="mb-4 text-sm text-gray-500 line-clamp-2 dark:text-gray-400">
                    {project.description}
                  </p>
                )}
                <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                  <span>{project._count?.tasks || 0} tasks</span>
                  <div className="flex -space-x-2">
                    {project.memberships?.slice(0, 3).map((m) => (
                      <div
                        key={m.id}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-medium text-indigo-600 ring-2 ring-white dark:bg-indigo-900 dark:text-indigo-300 dark:ring-gray-800"
                      >
                        {m.user.name.charAt(0).toUpperCase()}
                      </div>
                    ))}
                    {(project.memberships?.length || 0) > 3 && (
                      <div                         className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600 ring-2 ring-white dark:bg-gray-700 dark:text-gray-300 dark:ring-gray-800">
                        +{project.memberships!.length - 3}
                      </div>
                    )}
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
