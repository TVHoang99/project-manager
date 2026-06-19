import { create } from 'zustand';
import api from '@/lib/api';
import type { Project, Section, Task, Subtask, Comment, Tag, Membership, Status, Attachment } from '@/types';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  stats: { inProgress: number; completed: number; overdue: number } | null;
  fetchProjects: () => Promise<void>;
  fetchDashboardStats: () => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  createProject: (data: { name: string; description?: string; color?: string }) => Promise<Project>;
  updateProject: (id: string, data: { name?: string; description?: string; color?: string }) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  createSection: (projectId: string, name: string, statusId?: string) => Promise<Section>;
  updateSection: (id: string, name: string) => Promise<void>;
  deleteSection: (id: string) => Promise<void>;
  reorderSections: (sectionIds: string[]) => Promise<void>;
  createTask: (projectId: string, data: { title: string; sectionId?: string; description?: string }) => Promise<Task>;
  updateTask: (id: string, data: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  moveTask: (taskId: string, sectionId: string, position: number) => Promise<void>;
  fetchTaskDetails: (taskId: string) => Promise<Task>;
  addSubtask: (taskId: string, title: string) => Promise<Subtask>;
  updateSubtask: (subtaskId: string, data: Partial<Subtask>) => Promise<void>;
  deleteSubtask: (subtaskId: string) => Promise<void>;
  addComment: (taskId: string, content: string) => Promise<Comment>;
  deleteComment: (commentId: string) => Promise<void>;
  addTagToTask: (taskId: string, tagId: string) => Promise<void>;
  removeTagFromTask: (taskId: string, tagId: string) => Promise<void>;
  fetchTags: () => Promise<Tag[]>;
  createTag: (name: string, color: string) => Promise<Tag>;
  fetchMembers: (projectId: string) => Promise<Membership[]>;
  addMember: (projectId: string, email: string, role?: string) => Promise<Membership>;
  updateMemberRole: (projectId: string, userId: string, role: string) => Promise<void>;
  removeMember: (projectId: string, userId: string) => Promise<void>;
  fetchStatuses: (projectId: string) => Promise<Status[]>;
  createStatus: (projectId: string, name: string, color?: string) => Promise<Status>;
  updateStatus: (id: string, data: Partial<Status>) => Promise<void>;
  deleteStatus: (id: string) => Promise<void>;
  uploadAttachments: (taskId: string, files: File[]) => Promise<Attachment[]>;
  deleteAttachment: (attachmentId: string, taskId: string) => Promise<void>;
  uploadImage: (file: File) => Promise<{ url: string }>;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  stats: null,

  fetchProjects: async () => {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/projects');
      set({ projects: data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchDashboardStats: async () => {
    try {
      const { data } = await api.get('/tasks/user/stats');
      set({ stats: data });
    } catch (error) {
      console.error('Fetch dashboard stats error:', error);
    }
  },

  fetchProject: async (id: string) => {
    set({ isLoading: true });
    try {
      const { data } = await api.get(`/projects/${id}`);
      set({ currentProject: data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  createProject: async (data) => {
    const { data: project } = await api.post('/projects', data);
    set((state) => ({ projects: [project, ...state.projects] }));
    return project;
  },

  updateProject: async (id, data) => {
    const { data: updated } = await api.put(`/projects/${id}`, data);
    set((state) => ({
      projects: state.projects.map((p) => (p.id === id ? { ...p, ...updated } : p)),
      currentProject: state.currentProject?.id === id ? { ...state.currentProject, ...updated } : state.currentProject,
    }));
  },

  deleteProject: async (id) => {
    await api.delete(`/projects/${id}`);
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      currentProject: state.currentProject?.id === id ? null : state.currentProject,
    }));
  },

  createSection: async (projectId, name, statusId?: string) => {
    const { data: section } = await api.post(`/sections/project/${projectId}`, { name, statusId });
    set((state) => {
      if (state.currentProject?.id === projectId) {
        return {
          currentProject: {
            ...state.currentProject,
            sections: [...(state.currentProject.sections || []), { ...section, tasks: [] }],
          },
        };
      }
      return {};
    });
    return section;
  },

  updateSection: async (id, name) => {
    await api.put(`/sections/${id}`, { name });
    set((state) => {
      if (state.currentProject?.sections) {
        return {
          currentProject: {
            ...state.currentProject,
            sections: state.currentProject.sections.map((s) =>
              s.id === id ? { ...s, name } : s
            ),
          },
        };
      }
      return {};
    });
  },

  deleteSection: async (id) => {
    await api.delete(`/sections/${id}`);
    set((state) => {
      if (state.currentProject?.sections) {
        return {
          currentProject: {
            ...state.currentProject,
            sections: state.currentProject.sections.filter((s) => s.id !== id),
          },
        };
      }
      return {};
    });
  },

  reorderSections: async (sectionIds) => {
    await api.put('/sections/reorder', { sectionIds });
  },

  createTask: async (projectId, data) => {
    const { data: task } = await api.post(`/tasks/project/${projectId}`, data);
    set((state) => {
      if (state.currentProject?.id === projectId && state.currentProject.sections) {
        const sections = state.currentProject.sections.map((s) => {
          if (s.id === data.sectionId) {
            return { ...s, tasks: [...s.tasks, task] };
          }
          return s;
        });
        return { currentProject: { ...state.currentProject, sections } };
      }
      return {};
    });
    return task;
  },

  updateTask: async (id, data) => {
    const { data: updated } = await api.put(`/tasks/${id}`, data);
    set((state) => {
      if (state.currentProject?.sections) {
        const sections = state.currentProject.sections.map((s) => ({
          ...s,
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...updated } : t)),
        }));
        return { currentProject: { ...state.currentProject, sections } };
      }
      return {};
    });
  },

  deleteTask: async (id) => {
    await api.delete(`/tasks/${id}`);
    set((state) => {
      if (state.currentProject?.sections) {
        const sections = state.currentProject.sections.map((s) => ({
          ...s,
          tasks: s.tasks.filter((t) => t.id !== id),
        }));
        return { currentProject: { ...state.currentProject, sections } };
      }
      return {};
    });
  },

  moveTask: async (taskId, sectionId, position) => {
    const getProgress = (statusName: string): number => {
      const name = statusName.toLowerCase();
      if (name === 'to do' || name === 'todo') return 0;
      if (name === 'in progress') return 10;
      if (name === 'code review') return 80;
      if (name === 'testing') return 90;
      if (name === 'done') return 100;
      return 0;
    };

    set((state) => {
      if (state.currentProject?.sections) {
        let movedTask: Task | undefined;
        const sections = state.currentProject.sections.map((s) => {
          const taskIndex = s.tasks.findIndex((t) => t.id === taskId);
          if (taskIndex !== -1) {
            movedTask = s.tasks[taskIndex];
            return { ...s, tasks: s.tasks.filter((t) => t.id !== taskId) };
          }
          return s;
        });

        if (movedTask) {
          const targetSection = sections.find((s) => s.id === sectionId);
          if (targetSection) {
            const progress = targetSection.status?.name
              ? getProgress(targetSection.status.name)
              : movedTask.progress;
            const newTask: Task = {
              ...movedTask,
              sectionId,
              position,
              progress,
              section: targetSection.status ? { ...targetSection, tasks: [] } : movedTask.section,
            };
            targetSection.tasks.splice(position, 0, newTask);
          }
        }

        return { currentProject: { ...state.currentProject, sections } };
      }
      return {};
    });

    api.put('/tasks/reorder', { tasks: [{ id: taskId, sectionId, position }] });
  },

  fetchTaskDetails: async (taskId) => {
    const { data } = await api.get(`/tasks/${taskId}`);
    return data;
  },

  addSubtask: async (taskId, title) => {
    const { data } = await api.post(`/tasks/${taskId}/subtasks`, { title });
    return data;
  },

  updateSubtask: async (subtaskId, data) => {
    await api.put(`/tasks/subtasks/${subtaskId}`, data);
  },

  deleteSubtask: async (subtaskId) => {
    await api.delete(`/tasks/subtasks/${subtaskId}`);
  },

  addComment: async (taskId, content) => {
    const { data } = await api.post(`/comments/task/${taskId}`, { content });
    return data;
  },

  deleteComment: async (commentId) => {
    await api.delete(`/comments/${commentId}`);
  },

  addTagToTask: async (taskId, tagId) => {
    await api.post(`/tags/task/${taskId}`, { tagId });
  },

  removeTagFromTask: async (taskId, tagId) => {
    await api.delete(`/tags/task/${taskId}/tag/${tagId}`);
  },

  fetchTags: async () => {
    const { data } = await api.get('/tags');
    return data;
  },

  createTag: async (name, color) => {
    const { data } = await api.post('/tags', { name, color });
    return data;
  },

  fetchMembers: async (projectId) => {
    const { data } = await api.get(`/projects/${projectId}/members`);
    return data;
  },

  addMember: async (projectId, email, role) => {
    const { data } = await api.post(`/projects/${projectId}/members`, { email, role });
    return data;
  },

  updateMemberRole: async (projectId, userId, role) => {
    await api.put(`/projects/${projectId}/members/${userId}`, { role });
  },

  removeMember: async (projectId, userId) => {
    await api.delete(`/projects/${projectId}/members/${userId}`);
  },

  fetchStatuses: async (projectId) => {
    const { data } = await api.get(`/statuses/project/${projectId}`);
    return data;
  },

  createStatus: async (projectId, name, color) => {
    const { data } = await api.post(`/statuses/project/${projectId}`, { name, color });
    return data;
  },

  updateStatus: async (id, data) => {
    await api.put(`/statuses/${id}`, data);
  },

  deleteStatus: async (id) => {
    await api.delete(`/statuses/${id}`);
  },

  uploadAttachments: async (taskId, files) => {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    const { data } = await api.post(`/attachments/task/${taskId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    set((state) => {
      if (state.currentProject?.sections) {
        const sections = state.currentProject.sections.map((s) => ({
          ...s,
          tasks: s.tasks.map((t) => {
            if (t.id === taskId) {
              return {
                ...t,
                _count: {
                  ...t._count,
                  attachments: (t._count?.attachments || 0) + data.length,
                },
              };
            }
            return t;
          }),
        }));
        return { currentProject: { ...state.currentProject, sections } };
      }
      return {};
    });
    return data;
  },

  deleteAttachment: async (attachmentId, taskId) => {
    await api.delete(`/attachments/${attachmentId}`);
    set((state) => {
      if (state.currentProject?.sections) {
        const sections = state.currentProject.sections.map((s) => ({
          ...s,
          tasks: s.tasks.map((t) => {
            if (t.id === taskId) {
              return {
                ...t,
                _count: {
                  ...t._count,
                  attachments: Math.max((t._count?.attachments || 1) - 1, 0),
                },
              };
            }
            return t;
          }),
        }));
        return { currentProject: { ...state.currentProject, sections } };
      }
      return {};
    });
  },

  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post('/images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
    return { url: `${baseUrl}${data.url}` };
  },
}));
