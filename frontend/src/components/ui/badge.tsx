import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import type { TaskPriority } from '@/types';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'bg-indigo-100 text-indigo-800',
        secondary: 'bg-gray-100 text-gray-800',
        destructive: 'bg-red-100 text-red-800',
        outline: 'text-gray-600 border border-gray-300',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={badgeVariants({ variant })} {...props} />
  );
}

const statusColorMap: Record<string, { bg: string; text: string }> = {
  Todo: { bg: 'bg-gray-100', text: 'text-gray-800' },
  'In Progress': { bg: 'bg-blue-100', text: 'text-blue-800' },
  'Code Review': { bg: 'bg-yellow-100', text: 'text-yellow-800' },
  Testing: { bg: 'bg-purple-100', text: 'text-purple-800' },
  Done: { bg: 'bg-green-100', text: 'text-green-800' },
};

const priorityColors: Record<TaskPriority, { bg: string; text: string }> = {
  LOW: { bg: 'bg-gray-100', text: 'text-gray-800' },
  MEDIUM: { bg: 'bg-blue-100', text: 'text-blue-800' },
  HIGH: { bg: 'bg-orange-100', text: 'text-orange-800' },
  URGENT: { bg: 'bg-red-100', text: 'text-red-800' },
};

const priorityLabels: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

function StatusBadge({ status }: { status: string }) {
  const colors = statusColorMap[status] || { bg: 'bg-gray-100', text: 'text-gray-800' };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${colors.bg} ${colors.text}`}>
      {status}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const colors = priorityColors[priority];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${colors.bg} ${colors.text}`}>
      {priorityLabels[priority]}
    </span>
  );
}

export { Badge, StatusBadge, PriorityBadge, badgeVariants };
