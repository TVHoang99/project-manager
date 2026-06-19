'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { LayoutGrid, List, GanttChart, Settings, Users } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { BoardView } from '@/components/board/board-view';
import { ListView } from '@/components/list/list-view';
import { TimelineView } from '@/components/timeline/timeline-view';
import { ProjectMembersModal } from '@/components/project/project-members-modal';
import { StatusManager } from '@/components/project/status-manager';
import { useProjectStore } from '@/stores/projectStore';
import { useTranslations } from 'next-intl';

type ViewMode = 'board' | 'list' | 'timeline';

export default function ProjectPage() {
  const t = useTranslations();
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const { currentProject, fetchProject, isLoading } = useProjectStore();
  const [viewMode, setViewMode] = React.useState<ViewMode>('board');
  const [showMembersModal, setShowMembersModal] = React.useState(false);
  const [showStatusModal, setShowStatusModal] = React.useState(false);

  React.useEffect(() => {
    fetchProject(projectId);
  }, [projectId, fetchProject]);

  if (isLoading || !currentProject) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const viewButtons = [
    { mode: 'board' as const, icon: LayoutGrid, label: t('view.board') },
    { mode: 'list' as const, icon: List, label: t('view.list') },
    { mode: 'timeline' as const, icon: GanttChart, label: t('view.timeline') },
  ];

  return (
    <div className="flex h-full flex-col">
      <Header
        title={currentProject.name}
        action={
          <div className="flex items-center gap-2">
            <div className="flex gap-1 rounded-md border p-1 dark:border-gray-600">
              {viewButtons.map(({ mode, icon: Icon, label }) => (
                <Button
                  key={mode}
                  variant={viewMode === mode ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode(mode)}
                >
                  <Icon className="mr-1 h-4 w-4" />
                  {label}
                </Button>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={() => setShowStatusModal(true)}>
              <Settings className="mr-1 h-4 w-4" />
              {t('view.statuses')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowMembersModal(true)}>
              <Users className="mr-1 h-4 w-4" />
              {t('view.members')}
            </Button>
          </div>
        }
      />

      <div className="flex-1 overflow-hidden">
        {viewMode === 'board' && <BoardView onTaskClick={(taskId) => router.push(`/projects/${projectId}/tasks/${taskId}`)} />}
        {viewMode === 'list' && <ListView onTaskClick={(taskId) => router.push(`/projects/${projectId}/tasks/${taskId}`)} />}
        {viewMode === 'timeline' && <TimelineView />}
      </div>

      <ProjectMembersModal
        projectId={projectId}
        open={showMembersModal}
        onOpenChange={setShowMembersModal}
      />

      <StatusManager
        projectId={projectId}
        open={showStatusModal}
        onOpenChange={setShowStatusModal}
      />
    </div>
  );
}
