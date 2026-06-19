'use client';

import * as React from 'react';
import { Plus, Trash2, GripVertical, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProjectStore } from '@/stores/projectStore';
import { useTranslations } from 'next-intl';
import type { Status } from '@/types';

interface StatusManagerProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STATUS_COLORS = [
  '#6b7280', '#3b82f6', '#eab308', '#a855f7', '#22c55e',
  '#ef4444', '#f97316', '#06b6d4', '#ec4899', '#8b5cf6',
];

export function StatusManager({ projectId, open, onOpenChange }: StatusManagerProps) {
  const t = useTranslations();
  const { fetchStatuses, createStatus, updateStatus, deleteStatus, createSection, fetchProject } = useProjectStore();

  const [statuses, setStatuses] = React.useState<Status[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [newName, setNewName] = React.useState('');
  const [newColor, setNewColor] = React.useState(STATUS_COLORS[0]);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editingName, setEditingName] = React.useState('');
  const [confirmDelete, setConfirmDelete] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (projectId && open) {
      setLoading(true);
      fetchStatuses(projectId)
        .then(setStatuses)
        .finally(() => setLoading(false));
    }
  }, [projectId, open, fetchStatuses]);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    const status = await createStatus(projectId, newName.trim(), newColor);
    setStatuses([...statuses, status]);
    await createSection(projectId, newName.trim(), status.id);
    await fetchProject(projectId);
    setNewName('');
    setNewColor(STATUS_COLORS[0]);
  };

  const handleUpdate = async (id: string) => {
    if (!editingName.trim()) return;
    await updateStatus(id, { name: editingName.trim() });
    setStatuses(statuses.map(s => s.id === id ? { ...s, name: editingName.trim() } : s));
    setEditingId(null);
  };

  const handleDelete = async (id: string) => {
    await deleteStatus(id);
    setStatuses(statuses.filter(s => s.id !== id));
    setConfirmDelete(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('status.manageStatuses')}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              {statuses.map((status) => (
                <div key={status.id} className="flex items-center gap-2 rounded-lg border p-2 dark:border-gray-700">
                  <GripVertical className="h-4 w-4 text-gray-400 dark:text-gray-500 cursor-grab" />
                  <div
                    className="h-6 w-6 rounded-full cursor-pointer"
                    style={{ backgroundColor: status.color }}
                  />
                  {editingId === status.id ? (
                    <Input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={() => handleUpdate(status.id)}
                      onKeyDown={(e) => e.key === 'Enter' && handleUpdate(status.id)}
                      className="h-7 flex-1"
                      autoFocus
                    />
                  ) : (
                    <span
                      className="flex-1 text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer hover:text-gray-900 dark:hover:text-gray-100"
                      onClick={() => { setEditingId(status.id); setEditingName(status.name); }}
                    >
                      {status.name}
                    </span>
                  )}
                  <div className="relative">
                    {confirmDelete === status.id ? (
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(status.id)}>
                          {t('common.delete')}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400"
                        onClick={() => setConfirmDelete(status.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-4 dark:border-gray-700">
              <h4 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">{t('status.addStatus')}</h4>
              <div className="flex gap-2">
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={t('status.statusName')}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                />
                <Button onClick={handleAdd}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-2 flex gap-1">
                {STATUS_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewColor(color)}
                    className={`h-6 w-6 rounded-full ring-offset-2 dark:ring-offset-gray-900 ${newColor === color ? 'ring-2 ring-indigo-500' : ''}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
