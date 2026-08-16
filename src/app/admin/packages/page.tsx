'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useLocale } from '@/hooks/useLocale';

interface Package {
  id: string;
  name: string;
  meals_count: number;
  salads_count: number;
  created_at: string;
}

export default function AdminPackages() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPackage, setEditingPackage] = useState<Package | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    meals_count: 1,
    salads_count: 1
  });

  const { user } = useAuth();
  const { get, post, put } = useApi();
  const router = useRouter();
  const { t } = useLocale();

  useEffect(() => {
    // Check if user is admin
    if (!user || user.role !== 'admin') {
      router.push('/');
      return;
    }

    loadPackages();
  }, [user, router]);

  const loadPackages = async () => {
    try {
      const response = await get('/api/packages');
      if (response.success && response.data) {
        setPackages(response.data);
      }
    } catch (error) {
      console.error('Error loading packages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate that at least one count is greater than 0
    if (formData.meals_count <= 0 && formData.salads_count <= 0) {
      alert(t('packages.countError'));
      return;
    }

    try {
      let response;
      if (editingPackage) {
        response = await put(`/api/packages/${editingPackage.id}`, formData);
      } else {
        response = await post('/api/packages', formData);
      }

      if (response.success) {
        alert(editingPackage ? t('packages.updated') : t('packages.created'));
        setShowForm(false);
        setEditingPackage(null);
        setFormData({ name: '', meals_count: 1, salads_count: 1 });
        loadPackages();
      } else {
        alert(response.error || t('packages.saveFailed'));
      }
    } catch (error) {
      alert(t('packages.saveError'));
    }
  };

  const handleEdit = (pkg: Package) => {
    setEditingPackage(pkg);
    setFormData({
      name: pkg.name,
      meals_count: pkg.meals_count,
      salads_count: pkg.salads_count
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('packages.deleteConfirm'))) return;

    try {
      const response = await fetch(`/api/packages/${id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        alert(t('packages.deleted'));
        loadPackages();
      } else {
        alert(data.error || t('packages.deleteFailed'));
      }
    } catch (error) {
      alert(t('packages.deleteError'));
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
            <h1 className="text-2xl font-bold text-gray-900">{t('packages.title')}</h1>
            <Button onClick={() => {
              setShowForm(true);
              setEditingPackage(null);
              setFormData({ name: '', meals_count: 1, salads_count: 1 });
            }}>
              {t('packages.addNew')}
            </Button>
          </div>

          {showForm && (
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="text-lg font-medium mb-4">
                {editingPackage ? t('packages.editTitle') : t('packages.createTitle')}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label={t('packages.nameLabel')}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  placeholder={t('packages.namePlaceholder')}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label={t('packages.mealsLabel')}
                    type="number"
                    value={formData.meals_count}
                    onChange={(e) => setFormData({ ...formData, meals_count: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                  <Input
                    label={t('packages.saladsLabel')}
                    type="number"
                    value={formData.salads_count}
                    onChange={(e) => setFormData({ ...formData, salads_count: parseInt(e.target.value) || 0 })}
                    min="0"
                  />
                </div>
                <div className="flex gap-4">
                  <Button type="submit">
                    {editingPackage ? t('packages.updateButton') : t('packages.createButton')}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => {
                    setShowForm(false);
                    setEditingPackage(null);
                  }}>
                    {t('common.cancel')}
                  </Button>
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-lg shadow overflow-hidden">
            {packages.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                {t('packages.empty')}
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('packages.nameHeader')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('packages.mealsHeader')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('packages.saladsHeader')}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('common.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {packages.map((pkg) => (
                    <tr key={pkg.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {pkg.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {pkg.meals_count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {pkg.salads_count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Button
                          variant="secondary"
                          className="mr-2"
                          onClick={() => handleEdit(pkg)}
                        >
                          {t('common.edit')}
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => handleDelete(pkg.id)}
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

