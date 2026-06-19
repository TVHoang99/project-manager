'use client';

import * as React from 'react';
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, isWithinInterval } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useProjectStore } from '@/stores/projectStore';

export function TimelineView() {
  const { currentProject } = useProjectStore();
  const [currentDate, setCurrentDate] = React.useState(new Date());
  const [viewMode, setViewMode] = React.useState<'week' | 'month'>('week');

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: weekStart, end: addDays(weekEnd, 6) });

  const navigate = (direction: 'prev' | 'next') => {
    const daysToMove = viewMode === 'week' ? 7 : 30;
    setCurrentDate((prev) =>
      addDays(prev, direction === 'next' ? daysToMove : -daysToMove)
    );
  };

  const allTasks = currentProject?.sections?.flatMap((s) => s.tasks) || [];
  const tasksWithDates = allTasks.filter((t) => t.dueDate);

  if (!currentProject?.sections) {
    return (
      <div className="flex h-full items-center justify-center text-gray-500 dark:text-gray-400">
        Loading...
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b bg-white px-6 py-3 dark:bg-gray-900 dark:border-gray-800">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('prev')}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h3 className="text-sm font-medium">
            {format(weekStart, 'MMM d')} - {format(addDays(weekEnd, 6), 'MMM d, yyyy')}
          </h3>
          <Button variant="ghost" size="icon" onClick={() => navigate('next')}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentDate(new Date())}
          >
            Today
          </Button>
        </div>

        <div className="flex gap-1 rounded-md border p-1">
          <Button
            variant={viewMode === 'week' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('week')}
          >
            Week
          </Button>
          <Button
            variant={viewMode === 'month' ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('month')}
          >
            Month
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-64 flex-shrink-0 border-r bg-white dark:bg-gray-900 dark:border-gray-800">
          <div className="h-12 border-b px-4 py-3 dark:border-gray-800">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">TASKS</span>
          </div>
          <div className="overflow-y-auto">
            {tasksWithDates.map((task) => (
              <div
                key={task.id}
                className="flex items-center gap-2 border-b px-4 py-3 dark:border-gray-800"
              >
                {task.assignee && (
                  <Avatar className="h-5 w-5">
                    <AvatarImage src={task.assignee.avatar || undefined} />
                    <AvatarFallback className="text-[10px]">
                      {task.assignee.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                )}
                <span className="truncate text-sm text-gray-700 dark:text-gray-300">{task.title}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-x-auto">
          <div className="min-w-[800px]">
            <div className="flex border-b">
              {days.map((day) => (
                <div
                  key={day.toISOString()}
                  className={`flex-1 border-r px-2 py-3 text-center dark:border-gray-800 ${
                    isSameDay(day, new Date()) ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''
                  }`}
                >
                  <div className="text-xs text-gray-500 dark:text-gray-400">{format(day, 'EEE')}</div>
                  <div
                    className={`text-sm font-medium ${
                      isSameDay(day, new Date()) ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-900 dark:text-gray-100'
                    }`}
                  >
                    {format(day, 'd')}
                  </div>
                </div>
              ))}
            </div>

            <div className="relative">
              {tasksWithDates.map((task, index) => {
                const dueDate = new Date(task.dueDate!);
                const startDate = addDays(dueDate, -2);
                const dayWidth = 100 / days.length;

                const startDayIndex = days.findIndex((d) => isSameDay(d, startDate));
                const endDayIndex = days.findIndex((d) => isSameDay(d, dueDate));

                if (startDayIndex === -1 && endDayIndex === -1) return null;

                const left = Math.max(0, startDayIndex) * dayWidth;
                const width =
                  (Math.min(endDayIndex, days.length - 1) - Math.max(0, startDayIndex) + 1) *
                  dayWidth;

                return (
                  <div
                    key={task.id}
                    className="absolute flex h-10 items-center"
                    style={{
                      left: `${left}%`,
                      width: `${width}%`,
                      top: `${index * 44}px`,
                    }}
                  >
                    <div
                      className="flex h-8 w-full items-center rounded px-2 text-xs font-medium text-white"
                      style={{
                        backgroundColor: currentProject?.color || '#6366f1',
                      }}
                    >
                      <span className="truncate">{task.title}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
