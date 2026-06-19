'use client';

import * as React from 'react';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { ListRow } from './list-row';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProjectStore } from '@/stores/projectStore';
import type { Task } from '@/types';

interface ListViewProps {
  onTaskClick?: (taskId: string) => void;
}

export function ListView({ onTaskClick }: ListViewProps) {
  const { currentProject, createTask } = useProjectStore();
  const [expandedSections, setExpandedSections] = React.useState<Set<string>>(new Set());
  const [addingToSection, setAddingToSection] = React.useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = React.useState('');

  React.useEffect(() => {
    if (currentProject?.sections) {
      setExpandedSections(new Set(currentProject.sections.map((s) => s.id)));
    }
  }, [currentProject]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  const handleAddTask = async (sectionId: string) => {
    if (newTaskTitle.trim() && currentProject) {
      await createTask(currentProject.id, {
        title: newTaskTitle.trim(),
        sectionId,
      });
      setNewTaskTitle('');
      setAddingToSection(null);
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
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b bg-white px-6 py-3 dark:bg-gray-900 dark:border-gray-800">
        <div className="grid grid-cols-12 gap-4 text-xs font-medium text-gray-500 dark:text-gray-400">
          <div className="col-span-5">Task</div>
          <div className="col-span-2">Assignee</div>
          <div className="col-span-2">Due Date</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-1">Priority</div>
          <div className="col-span-1"></div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {currentProject.sections.map((section) => (
          <div key={section.id} className="border-b">
            <div className="flex items-center gap-2 bg-white px-6 py-2 dark:bg-gray-800/40">
              <button
                onClick={() => toggleSection(section.id)}
                className="flex items-center gap-1"
              >
                {expandedSections.has(section.id) ? (
                  <ChevronDown className="h-4 w-4 text-gray-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-gray-500" />
                )}
              </button>
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{section.name}</span>
              <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {section.tasks.length}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto h-6 w-6"
                onClick={() => setAddingToSection(section.id)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {expandedSections.has(section.id) && (
              <div>
                {section.tasks.map((task) => (
                  <ListRow key={task.id} task={task} onTaskClick={onTaskClick} sectionStatus={section.status} />
                ))}

                {addingToSection === section.id && (
                  <div className="border-t px-6 py-2">
                    <div className="flex items-center gap-2">
                      <Input
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="Task name"
                        className="h-8 text-sm"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddTask(section.id);
                          if (e.key === 'Escape') setAddingToSection(null);
                        }}
                        autoFocus
                      />
                      <Button size="sm" onClick={() => handleAddTask(section.id)}>
                        Add
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setAddingToSection(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
