'use client';

import * as React from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { BoardColumn } from './board-column';
import { BoardCard } from './board-card';
import { useProjectStore } from '@/stores/projectStore';
import type { Task } from '@/types';

interface BoardViewProps {
  onTaskClick?: (taskId: string) => void;
}

export function BoardView({ onTaskClick }: BoardViewProps) {
  const { currentProject, moveTask } = useProjectStore();
  const [activeTask, setActiveTask] = React.useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = currentProject?.sections
      ?.flatMap((s) => s.tasks)
      .find((t) => t.id === active.id);
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over || !currentProject?.sections) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    const sourceSection = currentProject.sections.find((s) =>
      s.tasks.some((t) => t.id === taskId)
    );
    const targetSection = currentProject.sections.find((s) => s.id === overId || s.tasks.some((t) => t.id === overId));

    if (!sourceSection || !targetSection) return;

    if (sourceSection.id === targetSection.id) {
      const oldIndex = sourceSection.tasks.findIndex((t) => t.id === taskId);
      const newIndex = targetSection.tasks.findIndex((t) => t.id === overId);
      if (oldIndex !== newIndex && newIndex !== -1) {
        moveTask(taskId, targetSection.id, newIndex);
      }
    } else {
      const newIndex = targetSection.tasks.findIndex((t) => t.id === overId);
      moveTask(taskId, targetSection.id, newIndex === -1 ? targetSection.tasks.length : newIndex);
    }
  };

  if (!currentProject?.sections) {
    return (
      <div className="flex h-full items-center justify-center text-gray-500">
        Loading...
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-full gap-4 overflow-x-auto p-4">
        {currentProject.sections.map((section) => (
          <BoardColumn key={section.id} section={section} onTaskClick={onTaskClick} />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? <BoardCard task={activeTask} isDragOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
