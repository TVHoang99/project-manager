'use client';

import * as React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format } from 'date-fns';
import DOMPurify from 'dompurify';
import { Calendar, MessageSquare, Paperclip, AlertTriangle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTranslations } from 'next-intl';
import type { Task } from '@/types';

interface BoardCardProps {
  task: Task;
  isDragOverlay?: boolean;
  onTaskClick?: (taskId: string) => void;
  sectionStatus?: { name: string; color: string } | null;
}

export function BoardCard({ task, isDragOverlay, onTaskClick, sectionStatus }: BoardCardProps) {
  const t = useTranslations();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const completedSubtasks = task.subtasks?.filter((s) => s.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  const isOverdue = task.dueDate && task.progress < 100 && new Date(task.dueDate) < new Date();
  const isCompleted = task.progress === 100;

  const overdueDays = isOverdue
    ? Math.ceil((new Date().getTime() - new Date(task.dueDate!).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  const handleClick = () => {
    if (!isDragOverlay && onTaskClick) {
      onTaskClick(task.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleClick}
      className={`group relative cursor-pointer rounded-lg border p-3 shadow-sm transition-shadow hover:shadow-md dark:shadow-lg dark:hover:shadow-xl ${
        isCompleted
          ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30'
          : isOverdue
            ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30'
            : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'
      } ${isDragging ? 'opacity-50' : ''} ${isDragOverlay ? 'shadow-lg' : ''}`}
    >
      {isOverdue && (
        <div className="absolute -top-2 -right-2 z-10 hidden group-hover:block">
          <div className="rounded-md bg-red-500 px-2 py-1 text-xs text-white shadow-lg whitespace-nowrap">
            {t('task.overdueDays', { days: overdueDays })}
          </div>
        </div>
      )}
      <div className="mb-2 flex items-start justify-between">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{task.title}</h4>
      </div>

      {task.description && (
        <div
          className="mb-2 text-xs text-gray-500 line-clamp-2 dark:text-gray-400 prose prose-xs max-w-none [&_img]:mt-1 [&_img]:mb-1 [&_img]:max-h-16 [&_img]:rounded [&_img]:object-cover"
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(task.description || '') }}
        />
      )}

      <div className="mb-2 flex items-center justify-between">
        <div className="flex -space-x-2">
          {task.assignmentHistory && task.assignmentHistory.length > 0 ? (
            task.assignmentHistory.slice(0, 5).map((history) => (
              <Avatar key={history.id} className="h-8 w-8 border-2 border-white dark:border-gray-900">
                <AvatarImage src={history.user.avatar || undefined} />
                <AvatarFallback className="text-xs">
                  {history.user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            ))
          ) : task.assignee ? (
            <Avatar className="h-8 w-8">
              <AvatarImage src={task.assignee.avatar || undefined} />
              <AvatarFallback className="text-xs">
                {task.assignee.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          ) : (
            <div />
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-20 rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              className="h-2 rounded-full bg-indigo-500 transition-all"
              style={{ width: `${task.progress}%` }}
            />
          </div>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{task.progress}%</span>
        </div>
      </div>

      {totalSubtasks > 0 && (
        <div className="mb-2">
          <div className="mb-1 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>{completedSubtasks}/{totalSubtasks}</span>
            <span>{totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              className="h-1.5 rounded-full bg-indigo-500 transition-all"
              style={{ width: `${totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              <span>{task._count?.comments || 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <Paperclip className="h-3 w-3" />
              <span>{task._count?.attachments || 0}</span>
            </div>
          </div>
          {task.dueDate && (
            <div className={`ml-auto flex items-center gap-1 ${isOverdue ? 'text-red-500 dark:text-red-400' : ''}`}>
              {isOverdue ? <AlertTriangle className="h-3 w-3" /> : <Calendar className="h-3 w-3" />}
              <span>{format(new Date(task.dueDate), 'dd/MM/yyyy')}</span>
            </div>
          )}
      </div>
    </div>
  );
}
