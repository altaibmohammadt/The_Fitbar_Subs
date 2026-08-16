'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useLocale } from '@/hooks/useLocale';

interface User {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'staff';
  created_at: string;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    role: 'staff' as 'admin' | 'staff'
  });

  const { user } = useAuth();
  const { get, post, delete: del } = useApi();
  const router = useRouter();
  const { t } = useLocale();

  useEffect(() => {
    // Check if user is admin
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate password length
    if (formData.password.length < 6) {
      alert(t('users.passwordMin'));
      return;
    }

    try {
      const response = await post('/api/users', formData);

      if (response.success) {
        alert(t('users.created'));
        setShowForm(false);
        setFormData({ name: '', username: '', password: '', role: 'staff' });
        loadUsers();
      } else {
        alert(response.error || t('users.createFailed'));
      }
    } catch (error) {
      alert(t('users.createError'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('users.deleteConfirm'))) return;

    try {
      const data = await del(`/api/users/${id}`);


      if (data.success) {
        alert(t('users.deleted'));
        loadUsers();
      } else {
        alert(data.error || t('users.deleteFailed'));
      }
    } catch (error) {
      alert(t('users.deleteError'));
    }
  };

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
                <Input
                  label={t('users.passwordLabel')}
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  placeholder={t('users.passwordPlaceholder')}
                  minLength={6}
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('users.roleLabel')}
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as 'admin' | 'staff' })}
                    className="input-field max-w-xs"
                  >
                    <option value="staff">{t('users.staffRole')}</option>
                    <option value="admin">{t('users.adminRole')}</option>
                  </select>
                </div>
                <div className="flex gap-4">
                  <Button type="submit">
                    {t('users.createButton')}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => {
                    setShowForm(false);
                  }}>
                    {t('common.cancel')}
                  </Button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-lg shadow overflow-hidden">
            {users.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                {t('users.empty')}
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('users.colName')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('users.colUsername')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('users.colRole')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('users.colCreated')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('users.colActions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {users.map((userItem) => (
                    <tr key={userItem.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {userItem.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {userItem.username}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${userItem.role === 'admin'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-blue-100 text-blue-800'
                          }`}>
                          {userItem.role === 'admin' ? t('users.adminRole') : t('users.staffRole')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(userItem.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Button
                          variant="danger"
                          onClick={() => handleDelete(userItem.id)}
                        >
                          {t('common.delete')}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

