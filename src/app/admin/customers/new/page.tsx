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
}

export default function NewCustomer() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    packageId: ''
  });
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingPackages, setLoadingPackages] = useState(true);
  
  const { user } = useAuth();
  const { post, get } = useApi();
  const router = useRouter();
  const { locale, t } = useLocale();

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
      setLoadingPackages(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.phone) {
      alert(t('customer.form.fillRequired'));
      return;
    }

    if (!/^\d{10}$/.test(formData.phone)) {
      alert(t('customer.form.validPhone'));
      return;
    }

    if (!formData.packageId) {
      alert(t('customer.form.selectPackage'));
      return;
    }

    setLoading(true);

    try {
      const response = await post('/api/customers', {
        name: formData.name,
        phone: formData.phone,
        packageId: formData.packageId
      });

      if (response.success) {
        alert(t('customer.form.added'));
        router.push('/admin');
      } else {
        alert(response.error || t('customer.form.addFailed'));
      }
    } catch (error) {
      alert(t('customer.form.addError'));
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation title={t('customer.form.addTitle')} />
      
      <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{t('customer.form.addTitle')}</h1>
            <p className="text-gray-600 mt-2">{t('customer.form.addSubtitle')}</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                label={`${t('common.name')} *`}
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t('customer.form.namePlaceholder')}
                required
              />

              <Input
                label={`${t('common.phone')} *`}
                type="tel"
                inputMode="numeric"
                pattern="\d{10}"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder={t('customer.form.phonePlaceholder')}
                helperText={t('customer.form.phoneHelper')}
                required
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t('customer.form.packageLabel')} *
                </label>
                {loadingPackages ? (
                  <div className="animate-pulse h-10 bg-gray-200 rounded-lg"></div>
                ) : packages.length === 0 ? (
                  <div className="text-red-600 text-sm">
                    {t('customer.form.noPackages')}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => router.push('/admin/packages')}
                      className="ml-2"
                    >
                      {t('customer.form.createPackages')}
                    </Button>
                  </div>
                ) : (
                  <select
                    value={formData.packageId}
                    onChange={(e) => setFormData(prev => ({ ...prev, packageId: e.target.value }))}
                    className="input-field"
                    required
                  >
                    <option value="">{t('customer.form.selectPackage')}</option>
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} ({pkg.meals_count || 0} {t('common.meals')}, {pkg.salads_count || 0} {t('common.salads')})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading || loadingPackages}>
                  {loading ? t('customer.form.addingButton') : t('customer.form.addButton')}
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => router.push('/admin')}
                >
                  {t('common.cancel')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

