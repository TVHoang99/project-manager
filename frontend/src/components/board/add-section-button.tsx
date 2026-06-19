'use client';

import * as React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProjectStore } from '@/stores/projectStore';

export function AddSectionButton() {
  const [isAdding, setIsAdding] = React.useState(false);
  const [name, setName] = React.useState('');
  const { currentProject, createSection } = useProjectStore();

  const handleAdd = async () => {
    if (name.trim() && currentProject) {
      await createSection(currentProject.id, name.trim());
      setName('');
      setIsAdding(false);
    }
  };

  if (isAdding) {
    return (
      <div className="w-72 flex-shrink-0 rounded-lg bg-white p-3 dark:bg-gray-800/60">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Section name"
          className="mb-2"
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd();
            if (e.key === 'Escape') setIsAdding(false);
          }}
          autoFocus
        />
        <div className="flex gap-2">
          <Button size="sm" onClick={handleAdd}>
            Add
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setIsAdding(false)}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Button
      variant="ghost"
      className="h-12 w-72 flex-shrink-0 justify-start text-gray-600 dark:text-gray-400 dark:hover:bg-gray-800/40"
      onClick={() => setIsAdding(true)}
    >
      <Plus className="mr-2 h-4 w-4" />
      Add section
    </Button>
  );
}
