import { create } from 'zustand';
import api from '@/lib/api';
import type { User, Project, UserRole } from '@/types';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  totalProjects: number;
  totalTasks: number;
  recentUsers: { id: string; name: string; email: string; role: string; createdAt: string }[];
}

interface AdminUser extends User {
  _count?: {
    ownedProjects: number;
    memberships: number;
    assignedTasks: number;
  };
}

interface AdminProject extends Project {
  isMember?: boolean;
  _count?: {
    tasks: number;
    memberships: number;
  };
}

interface AdminState {
  stats: AdminStats | null;
  users: AdminUser[];
  projects: AdminProject[];
  isLoading: boolean;
  fetchStats: () => Promise<void>;
  fetchUsers: (params?: { search?: string; role?: string; status?: string }) => Promise<void>;
  fetchProjects: () => Promise<void>;
  updateUser: (id: string, data: { role?: UserRole; isActive?: boolean }) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  createUser: (data: { email: string; password: string; name: string; role?: string }) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
}

export const useAdminStore = create<AdminState>((set) => ({
  stats: null,
  users: [],
  projects: [],
  isLoading: false,

  fetchStats: async () => {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/admin/stats');
      set({ stats: data.stats, users: data.recentUsers, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchUsers: async (params) => {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/admin/users', { params });
      set({ users: data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchProjects: async () => {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/admin/projects');
      set({ projects: data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  updateUser: async (id, data) => {
    await api.put(`/admin/users/${id}`, data);
    set((state) => ({
      users: state.users.map((u) =>
        u.id === id ? { ...u, ...data } : u
      )
    }));
  },

  deleteUser: async (id) => {
    await api.delete(`/admin/users/${id}`);
    set((state) => ({
      users: state.users.filter((u) => u.id !== id)
    }));
  },

  createUser: async (data) => {
    const { data: newUser } = await api.post('/admin/users', data);
    set((state) => ({
      users: [newUser, ...state.users]
    }));
  },

  deleteProject: async (id) => {
    await api.delete(`/admin/projects/${id}`);
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id)
    }));
  },
}));
