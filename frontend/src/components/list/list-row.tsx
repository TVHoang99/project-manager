'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { MoreHorizontal, Trash2, Pencil } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { StatusBadge, PriorityBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useProjectStore } from '@/stores/projectStore';
import type { Task } from '@/types';

interface ListRowProps {
  task: Task;
  onTaskClick?: (taskId: string) => void;
  sectionStatus?: { name: string; color: string } | null;
}

export function ListRow({ task, onTaskClick, sectionStatus }: ListRowProps) {
  const { updateTask, deleteTask, currentProject } = useProjectStore();
  const [showMenu, setShowMenu] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);

  const displayStatus: string = task.section?.status?.name || sectionStatus?.name || 'Todo';
  const isOverdue = displayStatus !== 'Done' && task.dueDate && new Date(task.dueDate) < new Date();

  const handleStatusChange = async (targetStatusId: string) => {
    const section = currentProject?.sections?.find(s => s.statusId === targetStatusId);
    if (section) {
      await updateTask(task.id, { sectionId: section.id });
    }
  };

  const toggleDone = async () => {
    if (displayStatus === 'Done') {
      const section = currentProject?.sections?.find(s => s.id === task.sectionId);
      handleStatusChange(section?.statusId || '');
    } else {
      const statuses = await useProjectStore.getState().fetchStatuses(currentProject?.id || '');
      const done = statuses.find(s => s.name === 'Done');
      if (done) handleStatusChange(done.id);
    }
  };

  const handleDelete = async () => {
    setShowMenu(false);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    await deleteTask(task.id);
  };

  return (
    <div className="group flex items-center border-b border-gray-100 px-6 py-3 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800/40">
      <div className="grid w-full grid-cols-12 items-center gap-4">
        <div className="col-span-5 flex items-center gap-3">
          <input
            type="checkbox"
            checked={displayStatus === 'Done'}
            onChange={toggleDone}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span
            className={`text-sm ${
              displayStatus === 'Done' ? 'text-gray-400 line-through' : 'text-gray-900 dark:text-gray-100'
            }`}
          >
            {task.title}
          </span>
        </div>

        <div className="col-span-2">
          {task.assignee && (
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={task.assignee.avatar || undefined} />
                <AvatarFallback className="text-xs">
                  {task.assignee.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-gray-600 dark:text-gray-400">{task.assignee.name}</span>
            </div>
          )}
        </div>

        <div className="col-span-2">
          {task.dueDate && (
            <span className="text-xs text-gray-600 dark:text-gray-400">
              {format(new Date(task.dueDate), 'MMM d, yyyy')}
            </span>
          )}
        </div>

        <div className="col-span-1">
          <div className="flex items-center gap-1">
            <StatusBadge status={displayStatus} />
            {isOverdue && (
              <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/50 dark:text-red-300">
                Overdue
              </span>
            )}
          </div>
        </div>

        <div className="col-span-1">
          <PriorityBadge priority={task.priority} />
        </div>

        <div className="col-span-1">
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 opacity-0 group-hover:opacity-100"
              onClick={() => setShowMenu(!showMenu)}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
            {showMenu && (
              <div className="absolute right-0 top-8 z-10 w-36 rounded-md border bg-white py-1 shadow-lg dark:bg-gray-800 dark:border-gray-700">
                <button
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={() => {
                    onTaskClick?.(task.id);
                    setShowMenu(false);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </button>
                <button
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-gray-100 dark:text-red-400 dark:hover:bg-gray-700"
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete Task"
        description="Are you sure you want to delete this task?"
        onConfirm={confirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  );
}
