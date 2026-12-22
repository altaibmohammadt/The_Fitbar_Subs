'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useLocale } from '@/hooks/useLocale';

type UserRole = 'admin' | 'staff' | 'user';

interface User {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  created_at: string;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  // Password visibility toggles
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Create form state
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    role: 'staff' as UserRole
  });

  // Edit user state
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState({
    name: '',
    username: '',
    role: 'staff' as UserRole,
    password: ''
  });

  // Change password state
  const [passwordUser, setPasswordUser] = useState<User | null>(null);
  const [passwordForm, setPasswordForm] = useState({
    newPassword: '',
    confirmPassword: ''
  });

  const [submitting, setSubmitting] = useState(false);

  const { user } = useAuth();
  const { get, post, put, delete: del } = useApi();
  const router = useRouter();
  const { t } = useLocale();

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      router.push('/');
      return;
    }

    loadUsers();
  }, [user, router]);

  const loadUsers = async () => {
    try {
      const response = await get('/api/users');
      if (response.success && response.data) {
        setUsers(response.data);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !searchTerm.trim() ||
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.username.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const resetForms = () => {
    setShowForm(false);
    setEditingUser(null);
    setPasswordUser(null);
    setShowCreatePassword(false);
    setShowEditPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password.length < 6) {
      alert(t('users.passwordMin'));
      return;
    }

    setSubmitting(true);
    try {
      const response = await post('/api/users', formData);

      if (response.success) {
        alert(t('users.created'));
        setShowForm(false);
        setShowCreatePassword(false);
        setFormData({ name: '', username: '', password: '', role: 'staff' });
        loadUsers();
      } else {
        alert(response.error || t('users.createFailed'));
      }
    } catch (error) {
      alert(t('users.createError'));
    } finally {
      setSubmitting(false);
    }
  };

  const openEditForm = (target: User) => {
    resetForms();
    setEditingUser(target);
    setEditFormData({
      name: target.name,
      username: target.username,
      role: target.role,
      password: ''
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    if (editFormData.password && editFormData.password.length < 6) {
      alert(t('users.passwordMin'));
      return;
    }

    const payload: {
      name: string;
      username: string;
      role: UserRole;
      password?: string;
    } = {
      name: editFormData.name.trim(),
      username: editFormData.username.trim(),
      role: editFormData.role
    };

    if (editFormData.password) {
      payload.password = editFormData.password;
    }

    setSubmitting(true);
    try {
      const response = await put(`/api/users/${editingUser.id}`, payload);
      if (response.success) {
        alert(t('users.updated'));
        setEditingUser(null);
        setShowEditPassword(false);
        setEditFormData({ name: '', username: '', role: 'staff', password: '' });
        loadUsers();
      } else {
        alert(response.error || t('users.updateFailed'));
      }
    } catch (error) {
      alert(t('users.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  const openPasswordForm = (target: User) => {
    resetForms();
    setPasswordUser(target);
    setPasswordForm({ newPassword: '', confirmPassword: '' });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordUser) return;

    if (passwordForm.newPassword.length < 6) {
      alert(t('users.passwordMin'));
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert(t('users.passwordMismatch'));
      return;
    }

    setSubmitting(true);
    try {
      const response = await put(`/api/users/${passwordUser.id}`, {
        password: passwordForm.newPassword
      });

      if (response.success) {
        alert(t('users.passwordUpdated'));
        setPasswordUser(null);
        setShowNewPassword(false);
        setShowConfirmPassword(false);
        setPasswordForm({ newPassword: '', confirmPassword: '' });
      } else {
        alert(response.error || t('users.passwordUpdateFailed'));
      }
    } catch (error) {
      alert(t('users.updateError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (user?.id === id) {
      alert(t('users.cannotDeleteSelf'));
      return;
    }

    if (!confirm(t('users.deleteConfirm'))) return;

    try {
      const data = await del(`/api/users/${id}`);

      if (data.success) {
        alert(t('users.deleted'));
        if (editingUser?.id === id) setEditingUser(null);
        if (passwordUser?.id === id) setPasswordUser(null);
        loadUsers();
      } else {
        alert(data.error || t('users.deleteFailed'));
      }
    } catch (error) {
      alert(t('users.deleteError'));
    }
  };

  const renderPasswordField = (
    label: string,
    value: string,
    onChange: (val: string) => void,
    visible: boolean,
    toggleVisible: () => void,
    options?: { required?: boolean; placeholder?: string }
  ) => (
    <div className="relative">
      <Input
        label={label}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={options?.required}
        placeholder={options?.placeholder || t('users.passwordPlaceholder')}
        minLength={6}
      />
      <button
        type="button"
        onClick={toggleVisible}
        className="absolute end-3 top-[34px] text-gray-500 hover:text-gray-700"
        aria-label={visible ? t('users.hidePassword') : t('users.showPassword')}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{t('users.title')}</h1>
            <Button onClick={() => {
              resetForms();
              setShowForm(true);
              setFormData({ name: '', username: '', password: '', role: 'staff' });
            }}>
              {t('users.addNew')}
            </Button>
          </div>

          {showForm && (
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-lg font-medium mb-4">{t('users.createTitle')}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label={t('users.nameLabel')}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder={t('users.namePlaceholder')}
                />
                <Input
                  label={t('users.usernameLabel')}
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                  placeholder={t('users.usernamePlaceholder')}
                />
                {renderPasswordField(
                  t('users.passwordLabel'),
                  formData.password,
                  (val) => setFormData({ ...formData, password: val }),
                  showCreatePassword,
                  () => setShowCreatePassword((prev) => !prev),
                  { required: true }
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('users.roleLabel')}
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                    className="input-field max-w-xs"
                  >
                    <option value="staff">{t('users.staffRole')}</option>
                    <option value="admin">{t('users.adminRole')}</option>
                    <option value="user">{t('users.userRole')}</option>
                  </select>
                </div>
                <div className="flex gap-4">
                  <Button type="submit" disabled={submitting}>
                    {t('users.createButton')}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                    {t('common.cancel')}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {editingUser && (
            <div className="bg-white rounded-lg shadow p-6 mb-6 border-2 border-primary/20">
              <h2 className="text-lg font-medium mb-4">
                {t('users.editTitle')} — {editingUser.username}
              </h2>
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <Input
                  label={t('users.nameLabel')}
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  required
                  placeholder={t('users.namePlaceholder')}
                />
                <Input
                  label={t('users.usernameLabel')}
                  value={editFormData.username}
                  onChange={(e) => setEditFormData({ ...editFormData, username: e.target.value })}
                  required
                  placeholder={t('users.usernamePlaceholder')}
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('users.roleLabel')}
                  </label>
                  <select
                    value={editFormData.role}
                    onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value as UserRole })}
                    className="input-field max-w-xs"
                  >
                    <option value="staff">{t('users.staffRole')}</option>
                    <option value="admin">{t('users.adminRole')}</option>
                    <option value="user">{t('users.userRole')}</option>
                  </select>
                </div>
                <div>
                  {renderPasswordField(
                    t('users.newPasswordLabel'),
                    editFormData.password,
                    (val) => setEditFormData({ ...editFormData, password: val }),
                    showEditPassword,
                    () => setShowEditPassword((prev) => !prev)
                  )}
                  <p className="text-xs text-gray-500 mt-1">{t('users.passwordOptionalHint')}</p>
                </div>
                <div className="flex gap-4">
                  <Button type="submit" disabled={submitting}>
                    {t('users.updateButton')}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setEditingUser(null)}>
                    {t('common.cancel')}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {passwordUser && (
            <div className="bg-white rounded-lg shadow p-6 mb-6 border-2 border-yellow-300">
              <h2 className="text-lg font-medium mb-4">
                {t('users.changePasswordTitle').replace('{name}', passwordUser.name)}
              </h2>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                {renderPasswordField(
                  t('users.newPasswordLabel'),
                  passwordForm.newPassword,
                  (val) => setPasswordForm({ ...passwordForm, newPassword: val }),
                  showNewPassword,
                  () => setShowNewPassword((prev) => !prev),
                  { required: true }
                )}
                {renderPasswordField(
                  t('users.confirmPasswordLabel'),
                  passwordForm.confirmPassword,
                  (val) => setPasswordForm({ ...passwordForm, confirmPassword: val }),
                  showConfirmPassword,
                  () => setShowConfirmPassword((prev) => !prev),
                  { required: true }
                )}
                <div className="flex gap-4">
                  <Button type="submit" disabled={submitting}>
                    {t('common.save')}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setPasswordUser(null)}>
                    {t('common.cancel')}
                  </Button>
                </div>
              </form>
            </div>
          )}

          {/* Search & Role Filter */}
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <input
              type="text"
              placeholder={t('users.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field max-w-md"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
              className="input-field max-w-[200px]"
            >
              <option value="all">{t('users.allRoles')}</option>
              <option value="admin">{t('users.adminRole')}</option>
              <option value="staff">{t('users.staffRole')}</option>
              <option value="user">{t('users.userRole')}</option>
            </select>
          </div>

          <div className="bg-white rounded-lg shadow overflow-hidden">
            {filteredUsers.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                {users.length === 0 ? t('users.empty') : t('users.noMatch')}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {t('users.colName')}
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {t('users.colUsername')}
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {t('users.colRole')}
                      </th>
                      <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {t('users.colCreated')}
                      </th>
                      <th className="px-6 py-3 text-end text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {t('users.colActions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredUsers.map((userItem) => {
                      const isCurrentUser = user?.id === userItem.id;
                      return (
                        <tr key={userItem.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {userItem.name}{' '}
                            {isCurrentUser && (
                              <span className="text-xs font-normal text-gray-500">
                                {t('users.currentUserBadge')}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {userItem.username}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${userItem.role === 'admin'
                              ? 'bg-purple-100 text-purple-800'
                              : userItem.role === 'staff'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-800'
                              }`}>
                              {userItem.role === 'admin'
                                ? t('users.adminRole')
                                : userItem.role === 'staff'
                                  ? t('users.staffRole')
                                  : t('users.userRole')}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(userItem.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-end text-sm font-medium">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => openEditForm(userItem)}
                              >
                                {t('common.edit')}
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => openPasswordForm(userItem)}
                              >
                                {t('users.changePassword')}
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleDelete(userItem.id)}
                                disabled={isCurrentUser}
                                title={isCurrentUser ? t('users.cannotDeleteSelf') : undefined}
                              >
                                {t('common.delete')}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
