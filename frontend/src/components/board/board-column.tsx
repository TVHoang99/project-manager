'use client';

import * as React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus, MoreHorizontal, Trash2, Pencil } from 'lucide-react';
import { BoardCard } from './board-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useProjectStore } from '@/stores/projectStore';
import type { Section } from '@/types';

interface BoardColumnProps {
  section: Section;
  onTaskClick?: (taskId: string) => void;
}

export function BoardColumn({ section, onTaskClick }: BoardColumnProps) {
  const [isAddingTask, setIsAddingTask] = React.useState(false);
  const [newTaskTitle, setNewTaskTitle] = React.useState('');
  const [isEditing, setIsEditing] = React.useState(false);
  const [editedName, setEditedName] = React.useState(section.name);
  const [showMenu, setShowMenu] = React.useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const { createTask, updateSection, deleteSection } = useProjectStore();

  const { setNodeRef, isOver } = useDroppable({ id: section.id });

  const statusColor = section.status?.color || '#6366f1';

  const handleAddTask = async () => {
    if (newTaskTitle.trim()) {
      await createTask(section.projectId, {
        title: newTaskTitle.trim(),
        sectionId: section.id,
      });
      setNewTaskTitle('');
      setIsAddingTask(false);
    }
  };

  const handleUpdateName = async () => {
    if (editedName.trim() && editedName !== section.name) {
      await updateSection(section.id, editedName.trim());
    }
    setIsEditing(false);
  };

  const handleDelete = async () => {
    setShowMenu(false);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    await deleteSection(section.id);
  };

  return (
    <div
      ref={setNodeRef}
      className={`flex w-72 flex-shrink-0 flex-col rounded-lg bg-white shadow-sm dark:bg-gray-800/60 dark:shadow-lg ${
        isOver ? 'ring-2 ring-indigo-500' : ''
      }`}
    >
      <div
        className="section-header flex items-center justify-between rounded-t-lg px-3 py-2.5"
        style={{ '--section-color': statusColor } as React.CSSProperties}
      >
        {isEditing ? (
          <Input
            value={editedName}
            onChange={(e) => setEditedName(e.target.value)}
            onBlur={handleUpdateName}
            onKeyDown={(e) => e.key === 'Enter' && handleUpdateName()}
            className="h-7 w-40 text-sm font-semibold"
            autoFocus
          />
        ) : (
          <h3 className="text-sm font-semibold text-white">
            {section.name} ({section.tasks.length})
          </h3>
        )}
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 text-white hover:bg-white/20"
            onClick={() => setShowMenu(!showMenu)}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-8 z-20 w-36 rounded-md border bg-white py-1 shadow-lg dark:bg-gray-800 dark:border-gray-700">
                <button
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                  onClick={() => { setIsEditing(true); setShowMenu(false); }}
                >
                  <Pencil className="h-4 w-4" /> Edit
                </button>
                <button
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-gray-100 dark:text-red-400 dark:hover:bg-gray-700"
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
        <SortableContext items={section.tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {section.tasks.map((task) => (
            <BoardCard key={task.id} task={task} onTaskClick={onTaskClick} sectionStatus={section.status} />
          ))}
        </SortableContext>

        {isAddingTask ? (
          <div className="rounded-lg border p-3 dark:border-gray-700">
            <Input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Task name"
              className="mb-2"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddTask();
                if (e.key === 'Escape') setIsAddingTask(false);
              }}
              autoFocus
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAddTask}>Add</Button>
              <Button size="sm" variant="ghost" onClick={() => setIsAddingTask(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            className="w-full justify-start text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            onClick={() => setIsAddingTask(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add task
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Delete Section"
        description="Are you sure you want to delete this section? Tasks will be moved to the first section."
        onConfirm={confirmDelete}
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  );
}
