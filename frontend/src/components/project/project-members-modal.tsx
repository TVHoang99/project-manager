'use client';

import * as React from 'react';
import { Trash2, Shield } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useProjectStore } from '@/stores/projectStore';
import { useTranslations } from 'next-intl';
import type { Membership, MemberRole } from '@/types';

interface ProjectMembersModalProps {
  projectId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ROLE_OPTIONS: { value: MemberRole; label: string }[] = [
  { value: 'OWNER', label: 'Owner' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'MEMBER', label: 'Member' },
  { value: 'VIEWER', label: 'Viewer' },
];

export function ProjectMembersModal({ projectId, open, onOpenChange }: ProjectMembersModalProps) {
  const t = useTranslations();
  const { fetchMembers, addMember, updateMemberRole, removeMember } = useProjectStore();

  const [members, setMembers] = React.useState<Membership[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [newEmail, setNewEmail] = React.useState('');
  const [newRole, setNewRole] = React.useState<MemberRole>('MEMBER');
  const [confirmDelete, setConfirmDelete] = React.useState<string | null>(null);

  const currentUser = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('user') || '{}') : null;

  const canManage = members.some(
    (m) => m.userId === currentUser?.id && ['OWNER', 'ADMIN'].includes(m.role)
  );

  React.useEffect(() => {
    if (projectId && open) {
      setLoading(true);
      fetchMembers(projectId)
        .then(setMembers)
        .finally(() => setLoading(false));
    }
  }, [projectId, open, fetchMembers]);

  const handleAddMember = async () => {
    if (!projectId || !newEmail.trim()) return;
    const member = await addMember(projectId, newEmail.trim(), newRole);
    setMembers([...members, member]);
    setNewEmail('');
    setNewRole('MEMBER');
  };

  const handleUpdateRole = async (userId: string, role: MemberRole) => {
    if (!projectId) return;
    await updateMemberRole(projectId, userId, role);
    setMembers(members.map((m) => m.userId === userId ? { ...m, role } : m));
  };

  const handleRemoveMember = async (userId: string) => {
    if (!projectId) return;
    await removeMember(projectId, userId);
    setMembers(members.filter((m) => m.userId !== userId));
    setConfirmDelete(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('members.title')}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-3">
              {members.map((member) => (
                <div key={member.id} className="flex items-center justify-between rounded-lg border p-3 dark:border-gray-700">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={member.user.avatar || undefined} />
                      <AvatarFallback>
                        {member.user.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{member.user.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{member.user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {canManage && member.userId !== currentUser?.id ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleUpdateRole(member.userId, e.target.value as MemberRole)}
                        className="rounded-md border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                      >
                        {ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                        <Shield className="h-3 w-3" />
                        {member.role}
                      </span>
                    )}
                    {canManage && member.userId !== currentUser?.id && (
                      <div className="relative">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-gray-400 dark:text-gray-500 hover:text-red-500 dark:hover:text-red-400"
                          onClick={() => setConfirmDelete(member.userId)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        {confirmDelete === member.userId && (
                          <div className="absolute right-0 top-full z-10 mt-1 w-48 rounded-md border bg-white p-2 shadow-lg dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
                            <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">{t('members.removeConfirm')}</p>
                            <div className="flex gap-2">
                              <Button size="sm" variant="destructive" onClick={() => handleRemoveMember(member.userId)}>
                                {t('common.delete')}
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>
                                {t('common.cancel')}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {canManage && (
              <div className="border-t pt-4 dark:border-gray-700">
                <h4 className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">{t('members.inviteMember')}</h4>
                <div className="flex gap-2">
                  <Input
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder={t('auth.email')}
                    type="email"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddMember()}
                  />
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as MemberRole)}
                    className="rounded-md border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  >
                    {ROLE_OPTIONS.filter((o) => o.value !== 'OWNER').map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <Button onClick={handleAddMember}>{t('members.invite')}</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
