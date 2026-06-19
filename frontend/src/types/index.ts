export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  role?: UserRole;
  isActive?: boolean;
  createdAt: string;
}

export type UserRole = 'ADMIN' | 'USER';

export interface Project {
  id: string;
  name: string;
  description: string | null;
  color: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  owner: User;
  memberships: Membership[];
  sections?: Section[];
  _count?: {
    tasks: number;
  };
}

export interface Section {
  id: string;
  name: string;
  position: number;
  projectId: string;
  statusId: string | null;
  createdAt: string;
  status?: Status | null;
  tasks: Task[];
}

export interface Status {
  id: string;
  name: string;
  color: string;
  position: number;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  progress: number;
  dueDate: string | null;
  position: number;
  projectId: string;
  sectionId: string | null;
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
  assignee?: User | null;
  section?: Section | null;
  project?: Project;
  subtasks?: Subtask[];
  tags?: TaskTag[];
  comments?: Comment[];
  assignmentHistory?: AssignmentHistory[];
  attachments?: Attachment[];
  _count?: {
    subtasks: number;
    comments: number;
    attachments: number;
  };
}

export interface AssignmentHistory {
  id: string;
  taskId: string;
  userId: string;
  assignedAt: string;
  user: User;
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  taskId: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  content: string;
  taskId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user: User;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface TaskTag {
  taskId: string;
  tagId: string;
  createdAt: string;
  tag: Tag;
}

export interface Attachment {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  taskId: string;
  createdAt: string;
}

export interface Membership {
  id: string;
  role: MemberRole;
  userId: string;
  projectId: string;
  createdAt: string;
  user: User;
}

export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
