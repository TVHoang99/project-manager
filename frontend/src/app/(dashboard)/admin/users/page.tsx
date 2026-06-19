'use client';

import * as React from 'react';
import { Plus, Search, MoreHorizontal, Trash2, Shield, ShieldOff, UserCheck, UserX } from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useAdminStore } from '@/stores/adminStore';
import { useAuthStore } from '@/stores/authStore';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { useTranslations } from 'next-intl';

export default function AdminUsersPage() {
  const t = useTranslations();
  const { user } = useAuthStore();
  const { users, fetchUsers, updateUser, deleteUser, createUser, isLoading } = useAdminStore();
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('');
  const [showCreateDialog, setShowCreateDialog] = React.useState(false);
  const [newUser, setNewUser] = React.useState({ name: '', email: '', password: '', role: 'USER' });
  const [actionMenu, setActionMenu] = React.useState<string | null>(null);
  const [deleteUserId, setDeleteUserId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user?.role !== 'ADMIN') { router.push('/dashboard'); return; }
    fetchUsers();
  }, [user, fetchUsers, router]);

  React.useEffect(() => {
    const debounce = setTimeout(() => {
      fetchUsers({ search, role: roleFilter, status: statusFilter });
    }, 300);
    return () => clearTimeout(debounce);
  }, [search, roleFilter, statusFilter, fetchUsers]);

  const handleToggleRole = async (userId: string, currentRole: string) => {
    await updateUser(userId, { role: currentRole === 'ADMIN' ? 'USER' : 'ADMIN' });
    setActionMenu(null);
  };

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    await updateUser(userId, { isActive: !currentStatus });
    setActionMenu(null);
  };

  const handleDelete = async (userId: string) => {
    setActionMenu(null);
    setDeleteUserId(userId);
  };

  const confirmDelete = async () => {
    if (deleteUserId) {
      await deleteUser(deleteUserId);
      setDeleteUserId(null);
    }
  };

  const handleCreateUser = async () => {
    if (newUser.name && newUser.email && newUser.password) {
      await createUser(newUser);
      setNewUser({ name: '', email: '', password: '', role: 'USER' });
      setShowCreateDialog(false);
    }
  };

  if (user?.role !== 'ADMIN') return null;

  return (
    <div className="flex h-full flex-col">
      <Header title={t('nav.manageUsers')} action={
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />{t('admin.createUser')}
        </Button>
      } />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200">
            <option value="">{t('table.role')}: All</option>
            <option value="ADMIN">Admin</option>
            <option value="USER">User</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200">
            <option value="">{t('table.status')}: All</option>
            <option value="active">{t('user.active')}</option>
            <option value="inactive">{t('user.inactive')}</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-lg border bg-white shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                {[t('table.user'), t('table.role'), t('table.status'), t('table.projects'), t('table.joined'), t('common.actions')].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">{t('common.loading')}</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">{t('common.noData')}</td></tr>
              ) : users.map((u, index) => (
                <tr key={u.id} className={`hover:bg-gray-50 dark:hover:bg-gray-700 ${index % 2 === 0 ? 'dark:bg-gray-800' : 'dark:bg-[#263040]'}`}>
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-600 dark:bg-indigo-900 dark:text-indigo-300">{u.name.charAt(0).toUpperCase()}</div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{u.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>
                      {u.role === 'ADMIN' && <Shield className="mr-1 h-3 w-3" />}{u.role}
                    </Badge>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {u.isActive ? t('user.active') : t('user.inactive')}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{u._count?.memberships || 0}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-right">
                    <div className="relative">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setActionMenu(actionMenu === u.id ? null : u.id)}>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                      {actionMenu === u.id && (
                        <div className="absolute right-0 top-8 z-10 w-48 rounded-md border bg-white py-1 shadow-lg dark:bg-gray-800 dark:border-gray-700 dark:shadow-lg">
                          {u.id !== user?.id && (
                            <>
                              <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700" onClick={() => handleToggleRole(u.id, u.role || 'USER')}>
                                {u.role === 'ADMIN' ? <><ShieldOff className="h-4 w-4" />{t('user.removeAdmin')}</> : <><Shield className="h-4 w-4" />{t('user.makeAdmin')}</>}
                              </button>
                              <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700" onClick={() => handleToggleStatus(u.id, u.isActive ?? true)}>
                                {u.isActive ? <><UserX className="h-4 w-4" />{t('user.deactivate')}</> : <><UserCheck className="h-4 w-4" />{t('user.activate')}</>}
                              </button>
                              <button className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-gray-100 dark:text-red-400 dark:hover:bg-gray-700" onClick={() => handleDelete(u.id)}>
                                <Trash2 className="h-4 w-4" />{t('user.deleteUser')}
                              </button>
                            </>
                          )}
                          {u.id === user?.id && <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">{t('user.yourAccount')}</div>}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('admin.createUser')}</DialogTitle>
            <DialogDescription>{t('admin.addUserHint')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium dark:text-gray-300">{t('auth.name')}</label>
              <Input value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder="John Doe" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium dark:text-gray-300">{t('auth.email')}</label>
              <Input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder="john@example.com" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium dark:text-gray-300">{t('auth.password')}</label>
              <Input type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="••••••••" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium dark:text-gray-300">{t('table.role')}</label>
              <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200">
                <option value="USER">User</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleCreateUser}>{t('common.create')}</Button>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleteUserId}
        onOpenChange={(open) => { if (!open) setDeleteUserId(null); }}
        title={t('user.deleteUser')}
        description={t('common.confirm')}
        onConfirm={confirmDelete}
        confirmText={t('common.delete')}
        variant="destructive"
      />
    </div>
  );
}
