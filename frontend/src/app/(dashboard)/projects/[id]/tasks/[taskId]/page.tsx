'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { ArrowLeft, Plus, Trash2, Send, Tag as TagIcon, Upload, File, Image, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Header } from '@/components/layout/header';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { useProjectStore } from '@/stores/projectStore';
import { useTranslations } from 'next-intl';
import { useRouter, useParams } from 'next/navigation';
import type { Task, Subtask, Tag, TaskPriority, Attachment } from '@/types';

const PRIORITY_OPTIONS: { value: TaskPriority; key: string }[] = [
  { value: 'LOW', key: 'task.low' },
  { value: 'MEDIUM', key: 'task.medium' },
  { value: 'HIGH', key: 'task.high' },
  { value: 'URGENT', key: 'task.urgent' },
];

const TAG_COLORS = [
  '#6366f1', '#8b5cf6', '#d946ef', '#ec4899', '#f43f5e',
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6',
];

export default function TaskDetailPage() {
  const t = useTranslations();
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  const taskId = params.taskId as string;

  const {
    fetchTaskDetails,
    updateTask,
    addSubtask,
    updateSubtask,
    deleteSubtask,
    addComment,
    deleteComment,
    addTagToTask,
    removeTagFromTask,
    fetchTags,
    createTag,
    currentProject,
    fetchProject,
    uploadAttachments,
    deleteAttachment,
  } = useProjectStore();

  const [task, setTask] = React.useState<Task | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [newSubtaskTitle, setNewSubtaskTitle] = React.useState('');
  const [newComment, setNewComment] = React.useState('');
  const [availableTags, setAvailableTags] = React.useState<Tag[]>([]);
  const [showTagPicker, setShowTagPicker] = React.useState(false);
  const [newTagName, setNewTagName] = React.useState('');
  const [newTagColor, setNewTagColor] = React.useState(TAG_COLORS[0]);
  const [showCreateTag, setShowCreateTag] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const MAX_FILE_SIZE = 10 * 1024 * 1024;

  React.useEffect(() => {
    fetchProject(projectId);
  }, [projectId, fetchProject]);

  React.useEffect(() => {
    if (taskId) {
      setLoading(true);
      fetchTaskDetails(taskId)
        .then(setTask)
        .finally(() => setLoading(false));
      fetchTags().then(setAvailableTags);
    }
  }, [taskId, fetchTaskDetails, fetchTags]);

  const handleUpdate = async (data: Partial<Task>) => {
    if (!task) return;
    await updateTask(task.id, data);
    setTask({ ...task, ...data });
  };

  const handleAddSubtask = async () => {
    if (!task || !newSubtaskTitle.trim()) return;
    const subtask = await addSubtask(task.id, newSubtaskTitle.trim());
    setTask({ ...task, subtasks: [...(task.subtasks || []), subtask] });
    setNewSubtaskTitle('');
  };

  const handleToggleSubtask = async (subtask: Subtask) => {
    if (!task) return;
    await updateSubtask(subtask.id, { completed: !subtask.completed });
    setTask({
      ...task,
      subtasks: (task.subtasks || []).map((s) =>
        s.id === subtask.id ? { ...s, completed: !s.completed } : s
      ),
    });
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    if (!task) return;
    await deleteSubtask(subtaskId);
    setTask({
      ...task,
      subtasks: (task.subtasks || []).filter((s) => s.id !== subtaskId),
    });
  };

  const handleAddComment = async () => {
    if (!task || !newComment.trim()) return;
    const comment = await addComment(task.id, newComment.trim());
    setTask({ ...task, comments: [comment, ...(task.comments || [])] });
    setNewComment('');
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!task) return;
    await deleteComment(commentId);
    setTask({
      ...task,
      comments: (task.comments || []).filter((c) => c.id !== commentId),
    });
  };

  const handleAddTag = async (tagId: string) => {
    if (!task) return;
    await addTagToTask(task.id, tagId);
    const tag = availableTags.find((t) => t.id === tagId);
    if (tag) {
      setTask({
        ...task,
        tags: [...(task.tags || []), { taskId: task.id, tagId, tag }],
      });
    }
    setShowTagPicker(false);
  };

  const handleRemoveTag = async (tagId: string) => {
    if (!task) return;
    await removeTagFromTask(task.id, tagId);
    setTask({
      ...task,
      tags: (task.tags || []).filter((t) => t.tagId !== tagId),
    });
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    const tag = await createTag(newTagName.trim(), newTagColor);
    setAvailableTags([...availableTags, tag]);
    setNewTagName('');
    setShowCreateTag(false);
    handleAddTag(tag.id);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !task) return;
    setFileError(null);
    const oversizedFiles = Array.from(files).filter(f => f.size > MAX_FILE_SIZE);
    if (oversizedFiles.length > 0) {
      setFileError(t('task.fileSizeError', { name: oversizedFiles[0].name }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setIsUploading(true);
    try {
      const uploaded = await uploadAttachments(task.id, Array.from(files));
      setTask({ ...task, attachments: [...(task.attachments || []), ...uploaded] });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!task) return;
    await deleteAttachment(attachmentId, task.id);
    setTask({
      ...task,
      attachments: (task.attachments || []).filter((a) => a.id !== attachmentId),
    });
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <Image className="h-4 w-4" />;
    if (mimeType.includes('pdf')) return <FileText className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const members = currentProject?.memberships || [];
  const currentUser = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : null;

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="flex h-full flex-col">
        <Header title={t('task.notFound')} />
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <p className="text-gray-500 dark:text-gray-400">{t('task.notFound')}</p>
            <Button variant="link" onClick={() => router.push(`/projects/${projectId}`)}>
              {t('common.backToProject')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Header
        title={task.title}
        action={
          <Button variant="ghost" size="sm" onClick={() => router.push(`/projects/${projectId}`)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('common.back')}
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl p-6">
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.title')}</label>
                <Input
                  value={task.title}
                  onChange={(e) => handleUpdate({ title: e.target.value })}
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.description')}</label>
                <RichTextEditor
                  content={task.description || ''}
                  onChange={(html) => handleUpdate({ description: html })}
                  placeholder={t('task.addDescription')}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.status')}</label>
                  <select
                    value={task.sectionId || ''}
                    onChange={(e) => {
                      const newSectionId = e.target.value || null;
                      handleUpdate({ sectionId: newSectionId });
                    }}
                    className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                  >
                    <option value="">{t('task.none')}</option>
                    {currentProject?.sections?.filter(s => s.statusId).map((s) => (
                      <option key={s.id} value={s.id}>{s.status?.name || s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.priority')}</label>
                  <select
                    value={task.priority}
                    onChange={(e) => handleUpdate({ priority: e.target.value as TaskPriority })}
                    className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                  >
                    {PRIORITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{t(opt.key)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.dueDate')}</label>
                  <Input
                    type="date"
                    value={task.dueDate ? format(new Date(task.dueDate), 'yyyy-MM-dd') : ''}
                    onChange={(e) => handleUpdate({ dueDate: e.target.value || null })}
                    className="mt-1"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.assignee')}</label>
                  <select
                    value={task.assigneeId || ''}
                    onChange={(e) => handleUpdate({ assigneeId: e.target.value || null })}
                    className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                  >
                    <option value="">{t('task.unassigned')}</option>
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>{m.user.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.subtasks')}</h3>
              <div className="space-y-2">
                {(task.subtasks || []).map((subtask) => (
                  <div key={subtask.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={subtask.completed}
                      onChange={() => handleToggleSubtask(subtask)}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className={`flex-1 text-sm ${subtask.completed ? 'text-gray-400 line-through' : 'text-gray-700 dark:text-gray-300'}`}>
                      {subtask.title}
                    </span>
                    <button
                      onClick={() => handleDeleteSubtask(subtask.id)}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder={t('task.addSubtask')}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddSubtask()}
                />
                <Button size="sm" onClick={handleAddSubtask}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.tags')}</h3>
              <div className="flex flex-wrap gap-2">
                {(task.tags || []).map(({ tag }) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium"
                    style={{ backgroundColor: tag.color + '20', color: tag.color }}
                  >
                    {tag.name}
                    <button onClick={() => handleRemoveTag(tag.id)} className="ml-1 hover:opacity-70">
                      <span className="sr-only">Remove</span>
                      &times;
                    </button>
                  </span>
                ))}
                <div className="relative">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowTagPicker(!showTagPicker)}
                  >
                    <TagIcon className="mr-1 h-3 w-3" />
                    {t('task.addTag')}
                  </Button>
                  {showTagPicker && (
                    <div className="absolute left-0 top-full z-10 mt-1 w-64 rounded-md border bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                      {availableTags
                        .filter((at) => !(task.tags || []).some((tt) => tt.tagId === at.id))
                        .map((tag) => (
                          <button
                            key={tag.id}
                            onClick={() => handleAddTag(tag.id)}
                            className="flex w-full items-center gap-2 rounded px-2 py-1 text-sm hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: tag.color }}
                            />
                            {tag.name}
                          </button>
                        ))}
                      <hr className="my-1" />
                      <button
                        onClick={() => { setShowCreateTag(true); setShowTagPicker(false); }}
                        className="flex w-full items-center gap-2 rounded px-2 py-1 text-sm text-indigo-600 hover:bg-gray-100 dark:text-indigo-400 dark:hover:bg-gray-700"
                      >
                        <Plus className="h-3 w-3" />
                        {t('task.createNewTag')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {showCreateTag && (
                <div className="flex gap-2">
                  <Input
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder={t('task.tagName')}
                  />
                  <div className="flex gap-1">
                    {TAG_COLORS.map((color) => (
                      <button
                        key={color}
                        onClick={() => setNewTagColor(color)}
                        className={`h-6 w-6 rounded-full ${newTagColor === color ? 'ring-2 ring-offset-2 ring-indigo-500' : ''}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <Button size="sm" onClick={handleCreateTag}>{t('common.create')}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowCreateTag(false)}>{t('common.cancel')}</Button>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.attachments')}</h3>
              <div className="flex flex-wrap gap-2">
                {(task.attachments || []).map((attachment) => (
                  <div
                    key={attachment.id}
                    className="group flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800"
                  >
                    <div className="text-gray-500 dark:text-gray-400">
                      {getFileIcon(attachment.mimeType)}
                    </div>
                    <div className="flex flex-col">
                      <a
                        href={`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}/uploads/${attachment.filename}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-indigo-600 hover:underline dark:text-indigo-400 max-w-[200px] truncate"
                        title={attachment.originalName}
                      >
                        {attachment.originalName}
                      </a>
                      <span className="text-xs text-gray-400">{formatFileSize(attachment.size)}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteAttachment(attachment.id)}
                      className="ml-2 text-gray-400 opacity-0 group-hover:opacity-100 hover:text-red-500"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleUploadFiles}
                  className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                  ) : (
                    <Upload className="mr-1 h-3 w-3" />
                  )}
                  {isUploading ? t('task.uploading') : t('task.uploadFiles')}
                </Button>
                {fileError && (
                  <p className="mt-2 text-sm text-red-500">{fileError}</p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('task.comments')}</h3>
              <div className="space-y-4">
                {(task.comments || []).map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={comment.user.avatar || undefined} />
                      <AvatarFallback className="text-xs">
                        {comment.user.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{comment.user.name}</span>
                        <span className="text-xs text-gray-500">
                          {format(new Date(comment.createdAt), 'MMM d, yyyy h:mm a')}
                        </span>
                        {(comment.userId === currentUser?.id) && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="text-gray-400 hover:text-red-500"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{comment.content}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={t('task.writeComment')}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                />
                <Button size="sm" onClick={handleAddComment}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
