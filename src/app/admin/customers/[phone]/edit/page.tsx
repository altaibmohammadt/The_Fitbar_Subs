'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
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

interface CustomerWithPackage {
  id: string;
  name: string;
  phone: string;
  subscription?: {
    id: string;
    remaining_meals: number;
    remaining_salads: number;
    package_id: string;
    package: {
      id: string;
      name: string;
      meals_count: number;
      salads_count: number;
    };
  };
}

export default function EditCustomer() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    packageId: ''
  });
  const [currentCustomer, setCurrentCustomer] = useState<CustomerWithPackage | null>(null);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [loadingCustomer, setLoadingCustomer] = useState(true);
  const [loadingPackages, setLoadingPackages] = useState(true);
  const [showPackageChangeConfirm, setShowPackageChangeConfirm] = useState(false);
  const [pendingPackageChange, setPendingPackageChange] = useState<Package | null>(null);

  const { user } = useAuth();
  const { get, put, post } = useApi();
  const router = useRouter();
  const params = useParams();
  const phone = params.phone as string;
  const { locale, t } = useLocale();

  const renewDays = 60;

  useEffect(() => {
    // Check if user is admin
    if (!user || user.role !== 'admin') {
      router.push('/');
      return;
    }

    loadCustomerData();
    loadPackages();
  }, [user, router, phone]);

  const loadCustomerData = async () => {
    try {
      const response = await get(`/api/customers/${phone}`);
      if (response.success && response.data) {
        const customerData: CustomerWithPackage = {
          id: response.data.id,
          name: response.data.name,
          phone: response.data.phone,
          subscription: response.data.subscription
        };
        setCurrentCustomer(customerData);
        setFormData({
          name: response.data.name,
          phone: response.data.phone,
          packageId: response.data.subscription?.package?.id || ''
        });
      } else {
        alert(t('customer.form.notFound'));
        router.push('/admin');
      }
    } catch (error) {
      console.error('Error loading customer:', error);
      alert(t('customer.form.loadError'));
      router.push('/admin');
    } finally {
      setLoadingCustomer(false);
    }
  };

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

  const calculateNewBalance = (newPackage: Package | null | undefined) => {
    if (!newPackage) {
      return {
        newMeals: 0,
        newSalads: 0,
        addedMeals: 0,
        addedSalads: 0
      };
    }

    if (!currentCustomer?.subscription) {
      return {
        newMeals: newPackage.meals_count || 0,
        newSalads: newPackage.salads_count || 0,
        addedMeals: newPackage.meals_count || 0,
        addedSalads: newPackage.salads_count || 0
      };
    }

    const currentMeals = currentCustomer.subscription?.remaining_meals || 0;
    const currentSalads = currentCustomer.subscription?.remaining_salads || 0;
    const newMeals = currentMeals + (newPackage.meals_count || 0);
    const newSalads = currentSalads + (newPackage.salads_count || 0);

    return {
      newMeals,
      newSalads,
      addedMeals: newPackage.meals_count || 0,
      addedSalads: newPackage.salads_count || 0
    };
  };

  const handlePackageChange = (newPackageId: string) => {
    if (!newPackageId) {
      setFormData(prev => ({ ...prev, packageId: '' }));
      return;
    }

    const newPackage = packages.find(pkg => pkg.id === newPackageId);
    if (!newPackage || newPackage.meals_count === undefined || newPackage.salads_count === undefined) {
      console.error('Package data is incomplete:', newPackage);
      alert(t('customer.form.incompletePackage'));
      return;
    }

    // If customer has a current subscription and is changing to a different package
    if (currentCustomer?.subscription &&
      currentCustomer.subscription?.package_id !== newPackageId) {
      setPendingPackageChange(newPackage);
      setShowPackageChangeConfirm(true);
    } else {
      // Just update the form data
      setFormData(prev => ({ ...prev, packageId: newPackageId }));
    }
  };

  const confirmPackageChange = () => {
    if (pendingPackageChange) {
      setFormData(prev => ({ ...prev, packageId: pendingPackageChange.id }));
      setShowPackageChangeConfirm(false);
      setPendingPackageChange(null);
    }
  };

  const cancelPackageChange = () => {
    setPendingPackageChange(null);
    setShowPackageChangeConfirm(false);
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

    // Only require package selection if customer doesn't have a subscription
    const needsPackage = !currentCustomer?.subscription;
    if (needsPackage && !formData.packageId) {
      alert(t('customer.form.selectPackageRequired'));
      return;
    }

    setLoading(true);

    try {
      const updateData: any = {
        name: formData.name,
        phone: formData.phone
      };

      // Only include packageId if it's being changed or customer needs a package
      if (formData.packageId && (needsPackage ||
        currentCustomer?.subscription?.package_id !== formData.packageId)) {
        updateData.packageId = formData.packageId;
      }

      const response = await put(`/api/customers/${phone}`, updateData);

      if (response.success) {
        const message = updateData.packageId ?
          t('customer.form.updatedWithPackage') :
          t('customer.form.updated');
        alert(message);
        router.push('/admin');
      } else {
        alert(response.error || t('customer.form.updateFailed'));
      }
    } catch (error) {
      console.error('Error updating customer:', error);
      alert(t('customer.form.updateError'));
    } finally {
      setLoading(false);
    }
  };

  const handleRenewSubscription = async () => {
    if (!currentCustomer) return;

    if (!confirm(t('customer.form.renewConfirm').replace('{name}', currentCustomer.name).replace('{days}', String(renewDays)))) {
      return;
    }

    setRenewing(true);
    try {
      const response = await post(`/api/customers/${phone}/renew`);
      if (response.success) {
        alert(t('customer.form.renewed'));
        await loadCustomerData();
      } else {
        alert(response.error || t('customer.form.renewFailed'));
      }
    } catch (error) {
      console.error('Error renewing subscription:', error);
      alert(t('customer.form.renewError'));
    } finally {
      setRenewing(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (loadingCustomer) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation title={t('customer.form.editTitle')} />
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation title={t('customer.form.editTitle')} />

      <div className="max-w-2xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{t('customer.form.editTitle')}</h1>
            <p className="text-gray-600 mt-2">{t('customer.form.editSubtitle')}</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                label={t('customer.form.nameLabel')}
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t('customer.form.namePlaceholder')}
                required
              />

              <Input
                label={t('customer.form.phoneLabel')}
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
                  {t('customer.form.packageLabel')}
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
                    onChange={(e) => handlePackageChange(e.target.value)}
                    className="input-field"
                    required={!currentCustomer?.subscription}
                  >
                    <option value="">{t('customer.form.selectPackage')}</option>
                    {packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.name} ({pkg.meals_count || 0} {t('common.meals')}, {pkg.salads_count || 0} {t('common.salads')})
                      </option>
                    ))}
                  </select>
                )}

                {currentCustomer?.subscription && (
                  <div className="mt-2 text-sm text-gray-600">
                    <p>{t('customer.form.currentRemaining')
                      .replace('{meals}', String(currentCustomer.subscription?.remaining_meals || 0))
                      .replace('{salads}', String(currentCustomer.subscription?.remaining_salads || 0))}</p>
                    {formData.packageId && formData.packageId !== currentCustomer.subscription?.package_id && (() => {
                      const selectedPackage = packages.find(p => p.id === formData.packageId);
                      if (selectedPackage) {
                        const balance = calculateNewBalance(selectedPackage);
                        return (
                          <p className="text-blue-600">
                            {t('customer.form.newBalance')
                              .replace('{meals}', String(balance.newMeals))
                              .replace('{salads}', String(balance.newSalads))}
                          </p>
                        );
                      }
                      return null;
                    })()}
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading || loadingPackages}>
                  {loading ? t('customer.form.updatingButton') : t('customer.form.updateButton')}
                </Button>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => router.push('/admin')}
                >
                  {t('common.cancel')}
                </Button>
              </div>

              {currentCustomer?.subscription && (
                <div className="border-t pt-4">
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={handleRenewSubscription}
                    disabled={renewing}
                    className="w-full"
                  >
                    {renewing ? t('customer.form.renewingButton') : t('customer.form.renewButton')}
                  </Button>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* Package Change Confirmation Dialog */}
      {showPackageChangeConfirm && pendingPackageChange && currentCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">{t('customer.form.confirmChangeTitle')}</h3>
            <div className="mb-4">
              <p className="text-gray-700 mb-2">
                {t('customer.form.confirmChangeText').replace('{name}', currentCustomer.name)}
              </p>
              <p className="font-medium">
                {t('customer.form.current')} {currentCustomer.subscription?.remaining_meals || 0} {t('common.meals')}, {currentCustomer.subscription?.remaining_salads || 0} {t('common.salads')}
              </p>
              <p className="text-gray-700 my-2">{t('customer.form.to')}</p>
              <p className="font-medium">
                {pendingPackageChange.name} ({pendingPackageChange.meals_count || 0} {t('common.meals')}, {pendingPackageChange.salads_count || 0} {t('common.salads')})
              </p>
              <div className="mt-3 p-3 bg-blue-50 rounded">
                <p className="text-blue-800">
                  <strong>{t('customer.form.newBalanceWillBe')}</strong>
                </p>
                {pendingPackageChange && (
                  <>
                    <p className="text-blue-700">
                      {calculateNewBalance(pendingPackageChange).newMeals} {t('common.meals')}, {calculateNewBalance(pendingPackageChange).newSalads} {t('common.salads')}
                    </p>
                    <p className="text-sm text-blue-600 mt-1">
                      (+{calculateNewBalance(pendingPackageChange).addedMeals} {t('common.meals')}, +{calculateNewBalance(pendingPackageChange).addedSalads} {t('common.salads')})
                    </p>
                  </>
                )}
              </div>
            </div>
            <div className="flex gap-3">
              <Button onClick={confirmPackageChange} className="flex-1">
                {t('customer.form.confirmChange')}
              </Button>
              <Button variant="secondary" onClick={cancelPackageChange} className="flex-1">
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

