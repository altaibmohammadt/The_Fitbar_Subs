'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SubscriptionAlerts } from '@/components/SubscriptionAlerts';
import { isOrderTakingEnabled, getOrderTakingDisabledReason, getLowBalanceThreshold } from '@/lib/subscriptions';
import { useLocale } from '@/hooks/useLocale';
import { usePolling } from '@/hooks/usePolling';
import { Customer, CustomerWithSubscription, Order } from '@/types';

export default function AdminDashboard() {
  const [customers, setCustomers] = useState<CustomerWithSubscription[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState<CustomerWithSubscription[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'customers' | 'orders'>('dashboard');

  // Order taking state
  const [searchPhone, setSearchPhone] = useState('');
  const [customer, setCustomer] = useState<CustomerWithSubscription | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [itemType, setItemType] = useState<'meal' | 'salad'>('meal');

  const { user } = useAuth();
  const { get, post, put } = useApi();
  const router = useRouter();
  const { locale, t } = useLocale();
  const lowThreshold = getLowBalanceThreshold();

  const translateBlockReason = (reason: string | null) => {
    if (!reason) return null;
    if (reason === 'Subscription has expired') return t('order.blockedExpired');
    if (reason === 'Order taking is disabled for this customer') return t('order.blockedDisabled');
    return reason;
  };

  const typeNoun = (type: 'meal' | 'salad') => {
    if (locale !== 'ar') return type;
    return type === 'meal' ? 'وجبة' : 'سلطة';
  };

  // Helper functions for balance checking
  const getBalanceStatus = (type: 'meal' | 'salad') => {
    if (!customer?.subscription) {
      return { status: 'no-subscription', message: t('admin.noBalanceNoSub'), color: 'red' };
    }

    const remaining = type === 'meal' ? customer.subscription.remaining_meals : customer.subscription.remaining_salads;
    const noun = typeNoun(type);

    if (remaining <= 0) {
      return { status: 'zero', message: locale === 'ar' ? `لا توجد ${noun} متبقية` : `No ${type}s remaining`, color: 'red' };
    } else if (remaining <= lowThreshold) {
      return { status: 'low', message: locale === 'ar' ? `رصيد منخفض: ${remaining} ${noun} متبقية فقط` : `Low balance: only ${remaining} ${type}${remaining === 1 ? '' : 's'} remaining`, color: 'yellow' };
    } else {
      return { status: 'sufficient', message: locale === 'ar' ? `${remaining} ${noun} متبقية` : `${remaining} ${type}${remaining === 1 ? '' : 's'} remaining`, color: 'green' };
    }
  };

  const canOrderItem = (type: 'meal' | 'salad') => {
    if (!customer?.subscription) return false;
    if (!isOrderTakingEnabled(customer.subscription.end_date, customer.subscription.taking_orders)) return false;
    return type === 'meal' ? customer.subscription.remaining_meals > 0 : customer.subscription.remaining_salads > 0;
  };

  const getOrderTakingBlockReason = () => {
    if (!customer?.subscription) return null;
    return translateBlockReason(getOrderTakingDisabledReason(customer.subscription.end_date, customer.subscription.taking_orders));
  };

  useEffect(() => {
    // Check if user is admin or staff
    if (!user || (user.role !== 'admin' && user.role !== 'staff')) {
      router.push('/');
      return;
    }

    loadCustomers();
    loadOrders();
  }, [user, router]);

  useEffect(() => {
    // Filter customers based on search term
    const filtered = customers.filter(customer =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.phone.includes(searchTerm)
    );
    setFilteredCustomers(filtered);
  }, [customers, searchTerm]);

  const loadCustomers = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const response = await get('/api/customers');
      if (response.success && response.data) {
        setCustomers(response.data);
      } else {
        console.error('Failed to load customers:', response.error);
        alert(t('admin.customersLoadFailed'));
      }
    } catch (error) {
      console.error('Error loading customers:', error);
      alert(t('admin.connectionError'));
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    try {
      const response = await get('/api/orders');
      if (response.success && response.data) {
        setOrders(response.data);
      }
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const searchCustomer = async () => {
    if (!searchPhone || !/^\d{10}$/.test(searchPhone)) {
      alert(t('admin.enterValidPhone'));
      return;
    }

    setLoadingOrder(true);
    try {
      const response = await get(`/api/customers/${searchPhone}`);
      if (response.success && response.data) {
        setCustomer(response.data);
      } else {
        setCustomer(null);
        alert(t('admin.customerNotFound'));
      }
    } catch (error) {
      alert(t('admin.searchError'));
    } finally {
      setLoadingOrder(false);
    }
  };

  const handleAddOrder = async () => {
    if (!customer) return;

    // Check if customer can order the selected item
    if (!canOrderItem(itemType)) {
      const blockReason = getOrderTakingBlockReason();
      if (blockReason) {
        alert(blockReason);
        return;
      }
      const balanceStatus = getBalanceStatus(itemType);
      alert(balanceStatus.message);
      return;
    }

    try {
      const response = await post('/api/orders', {
        customerPhone: customer.phone,
        itemType
      });

      if (response.success) {
        alert(t('admin.orderRecorded'));
        setCustomer(null);
        setSearchPhone('');
        setItemType('meal');
        loadOrders(); // Refresh orders list
      } else {
        alert(response.error || t('admin.orderFailed'));
      }
    } catch (error) {
      alert(t('admin.orderError'));
    }
  };

  const handleDeleteCustomer = async (phone: string) => {
    if (!confirm(t('admin.deleteConfirm'))) {
      return;
    }

    try {
      const response = await fetch(`/api/customers/${phone}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success) {
        setCustomers(prev => prev.filter(customer => customer.phone !== phone));
        alert(t('admin.customerDeleted'));
      } else {
        alert(result.error || t('admin.deleteFailed'));
      }
    } catch (error) {
      console.error('Error deleting customer:', error);
      alert(t('admin.connectionError'));
    }
  };

  const handleToggleTakingOrders = async (c: CustomerWithSubscription) => {
    if (!c.subscription) return;

    const currentlyEnabled = isOrderTakingEnabled(c.subscription.end_date, c.subscription.taking_orders);
    const action = currentlyEnabled ? t('admin.toggleDisable') : t('admin.toggleEnable');
    if (!confirm(t('admin.toggleConfirm').replace('{action}', action).replace('{name}', c.name))) return;

    try {
      const response = await put(`/api/customers/${c.phone}`, { takingOrders: !currentlyEnabled });
      if (response.success) {
        loadCustomers(false);
      } else {
        alert(response.error || t('admin.toggleUpdateFailed'));
      }
    } catch (error) {
      alert(t('admin.toggleUpdateError'));
    }
  };

  const handleRenewSubscription = async (c: CustomerWithSubscription) => {
    if (!c.subscription) return;

    if (!confirm(t('customer.form.renewConfirm').replace('{name}', c.name).replace('{days}', '60'))) return;

    try {
      const response = await post(`/api/customers/${c.phone}/renew`);
      if (response.success) {
        alert(t('customer.form.renewed'));
        loadCustomers(false);
      } else {
        alert(response.error || t('customer.form.renewFailed'));
      }
    } catch (error) {
      alert(t('customer.form.renewError'));
    }
  };

  const refreshData = () => {
    loadCustomers(false);
    loadOrders();
  };

  usePolling(refreshData, 60000);

  const renderTabButton = (tab: string, label: string) => (
    <button
      onClick={() => setActiveTab(tab as any)}
      className={`px-6 py-3 text-sm font-medium rounded-lg transition-colors ${activeTab === tab
        ? 'bg-primary text-white'
        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        }`}
    >
      {label}
    </button>
  );

  if (!user || (user.role !== 'admin' && user.role !== 'staff')) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation title={t('admin.title')} notificationsCustomers={customers} />

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('admin.title')}</h1>
            <p className="text-gray-600">{t('admin.subtitle')}</p>
          </div>

          {/* Subscription expiry notifications */}
          <SubscriptionAlerts customers={customers} />

          {/* Tab Navigation */}
          <div className="mb-6 flex space-x-2 border-b border-gray-200">
            {renderTabButton('dashboard', t('admin.tab.dashboard'))}
            {renderTabButton('customers', t('admin.tab.customers'))}
            {renderTabButton('orders', t('admin.tab.orders'))}
          </div>

          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Quick Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-sm">
                  <div className="flex items-center">
                    <div className="p-3 bg-blue-100 rounded-full">
                      <span className="text-2xl">👥</span>
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-medium text-gray-900">{t('admin.stat.totalCustomers')}</h3>
                      <p className="text-2xl font-bold text-blue-600">{customers.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm">
                  <div className="flex items-center">
                    <div className="p-3 bg-green-100 rounded-full">
                      <span className="text-2xl">🛒</span>
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-medium text-gray-900">{t('admin.stat.totalOrders')}</h3>
                      <p className="text-2xl font-bold text-green-600">{orders.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-sm">
                  <div className="flex items-center">
                    <div className="p-3 bg-purple-100 rounded-full">
                      <span className="text-2xl">🍽️</span>
                    </div>
                    <div className="ml-4">
                      <h3 className="text-lg font-medium text-gray-900">{t('admin.stat.todayOrders')}</h3>
                      <p className="text-2xl font-bold text-purple-600">
                        {orders.filter(order =>
                          new Date(order.created_at).toDateString() === new Date().toDateString()
                        ).length}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 mb-4">{t('admin.quickActions')}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Button onClick={() => setActiveTab('orders')} className="w-full">
                    {t('admin.takeOrder')}
                  </Button>
                  {user.role === 'admin' && (
                    <>
                      <Button
                        variant="secondary"
                        onClick={() => router.push('/admin/customers/new')}
                        className="w-full"
                      >
                        {t('admin.addCustomer')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => router.push('/admin/packages')}
                        className="w-full"
                      >
                        {t('admin.managePackages')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => router.push('/admin/users')}
                        className="w-full"
                      >
                        {t('admin.manageUsers')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => router.push('/admin/reports')}
                        className="w-full"
                      >
                        {t('admin.viewReports')}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Customers Tab */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">{t('admin.customerManagement')}</h2>
                <div className="space-x-2">
                  {user.role === 'admin' && (
                    <Button onClick={() => router.push('/admin/customers/new')}>
                      {t('admin.addNewCustomer')}
                    </Button>
                  )}
                </div>
              </div>

              {/* Search */}
              <div>
                <input
                  type="text"
                  placeholder={t('admin.searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-field max-w-md"
                />
              </div>

              {/* Customers Table */}
              <div className="bg-white shadow-sm rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {t('common.name')}
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {t('common.phone')}
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {t('common.createdAt')}
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {t('common.subscription')}
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {t('common.actions')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {loading ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-4 text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                          </td>
                        </tr>
                      ) : filteredCustomers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                            {searchTerm ? t('admin.noCustomersSearch') : t('admin.noCustomers')}
                          </td>
                        </tr>
                      ) : (
                        filteredCustomers.map((customer) => (
                          <tr key={customer.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {customer.name}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {customer.phone}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(customer.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {customer.subscription ? (
                                <div className="space-y-1">
                                  <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                    {customer.subscription.package.name}
                                  </div>
                                  <div className="flex items-center space-x-2 text-xs">
                                    <span className={`font-medium ${customer.subscription.remaining_meals <= 0 ? 'text-red-600' :
                                      customer.subscription.remaining_meals <= lowThreshold ? 'text-yellow-600' : 'text-green-600'
                                      }`}>
                                      🍽️ {customer.subscription.remaining_meals}
                                    </span>
                                    <span className={`font-medium ${customer.subscription.remaining_salads <= 0 ? 'text-red-600' :
                                      customer.subscription.remaining_salads <= lowThreshold ? 'text-yellow-600' : 'text-green-600'
                                      }`}>
                                      🥗 {customer.subscription.remaining_salads}
                                    </span>
                                  </div>
                                  <div className={`text-xs ${(() => {
                                    if (!customer.subscription?.end_date) return 'text-gray-400';
                                    const days = Math.ceil((new Date(customer.subscription.end_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
                                    if (days < 0) return 'text-red-600';
                                    if (days <= 7) return 'text-yellow-600';
                                    return 'text-green-600';
                                  })()}`}>
                                    {customer.subscription.end_date
                                      ? `${t('common.expires')} ${new Date(customer.subscription.end_date).toLocaleDateString()}`
                                      : t('common.noExpirySet')}
                                  </div>
                                  {user.role === 'admin' && (
                                    <div className="flex flex-wrap items-center gap-1 mt-1">
                                      <button
                                        onClick={() => handleToggleTakingOrders(customer)}
                                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${isOrderTakingEnabled(customer.subscription.end_date, customer.subscription.taking_orders)
                                          ? 'bg-green-100 text-green-800'
                                          : 'bg-red-100 text-red-800'
                                          }`}
                                      >
                                        {isOrderTakingEnabled(customer.subscription.end_date, customer.subscription.taking_orders)
                                          ? t('admin.takingOrdersOn')
                                          : t('admin.takingOrdersOff')}
                                      </button>
                                      <button
                                        onClick={() => handleRenewSubscription(customer)}
                                        className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200"
                                      >
                                        {t('common.renew')}
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                  {t('common.noSubscription')}
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                              {user.role === 'admin' && (
                                <>
                                  <Button
                                    size="sm"
                                    onClick={() => router.push(`/admin/customers/${customer.phone}/edit`)}
                                  >
                                    {t('common.edit')}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="danger"
                                    onClick={() => handleDeleteCustomer(customer.phone)}
                                  >
                                    {t('common.delete')}
                                  </Button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('admin.takeOrderTitle')}</h2>
                <p className="text-gray-600">{t('admin.takeOrderSubtitle')}</p>
              </div>

              {/* Search Section */}
              <div className="bg-white rounded-lg shadow-sm p-6 max-w-2xl mx-auto">
                <h3 className="text-xl font-semibold mb-4">{t('admin.searchCustomer')}</h3>
                <div className="flex gap-4 items-end">
                  <div className="flex-1">
                    <Input
                      label={t('admin.phoneNumber')}
                      type="tel"
                      inputMode="numeric"
                      pattern="\d{10}"
                      placeholder={t('admin.phonePlaceholder')}
                      value={searchPhone}
                      onChange={(e) => setSearchPhone(e.target.value)}
                    />
                  </div>
                  <Button onClick={searchCustomer} disabled={loadingOrder}>
                    {loadingOrder ? t('common.searching') : t('common.search')}
                  </Button>
                </div>
              </div>

              {/* Customer Found - Order Section */}
              {customer && (
                <div className="bg-white rounded-lg shadow-sm p-6 max-w-2xl mx-auto">
                  <h3 className="text-xl font-semibold mb-4 text-green-600">{t('admin.customerFound')}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">{t('common.name')}</label>
                      <p className="text-lg font-semibold">{customer.name}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">{t('common.phone')}</label>
                      <p className="text-lg">{customer.phone}</p>
                    </div>
                  </div>

                  {/* Balance Information */}
                  {customer.subscription ? (
                    <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-lg font-semibold mb-3">{t('admin.currentBalance')}</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center justify-between p-3 bg-white rounded border">
                          <span className="font-medium">🍽️ {t('common.meals')}:</span>
                          <div className="text-right">
                            <span className={`font-bold ${customer.subscription.remaining_meals <= 0 ? 'text-red-600' :
                              customer.subscription.remaining_meals <= lowThreshold ? 'text-yellow-600' : 'text-green-600'
                              }`}>
                              {customer.subscription.remaining_meals}
                            </span>
                            <span className="text-sm text-gray-500 ml-1">{t('common.remaining')}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-white rounded border">
                          <span className="font-medium">🥗 {t('common.salads')}:</span>
                          <div className="text-right">
                            <span className={`font-bold ${customer.subscription.remaining_salads <= 0 ? 'text-red-600' :
                              customer.subscription.remaining_salads <= lowThreshold ? 'text-yellow-600' : 'text-green-600'
                              }`}>
                              {customer.subscription.remaining_salads}
                            </span>
                            <span className="text-sm text-gray-500 ml-1">{t('common.remaining')}</span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 text-sm text-gray-600">
                        {t('common.package')}: <span className="font-medium">{customer.subscription.package.name}</span>
                      </div>
                      <div className="mt-1 text-sm">
                        {customer.subscription.end_date ? (() => {
                          const days = Math.ceil((new Date(customer.subscription.end_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
                          if (days < 0) {
                            return <span className="text-red-600 font-medium">⛔ {t('common.expiredOn')} {new Date(customer.subscription.end_date).toLocaleDateString()}</span>;
                          }
                          if (days <= 7) {
                            return <span className="text-yellow-600 font-medium">⚠️ {t('common.expiresIn')} {days} {days === 1 ? t('common.day') : t('common.days')} ({new Date(customer.subscription.end_date).toLocaleDateString()})</span>;
                          }
                          return <span className="text-gray-600">{t('common.expires')} {new Date(customer.subscription.end_date).toLocaleDateString()}</span>;
                        })() : (
                          <span className="text-gray-400">{t('common.noExpiryDate')}</span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-700 font-medium">{t('admin.noActiveSubscription')}</p>
                    </div>
                  )}

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin.itemType')}</label>
                    <select
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value as 'meal' | 'salad')}
                      className="input-field max-w-xs"
                    >
                      <option value="meal">{t('admin.meal')}</option>
                      <option value="salad">{t('admin.salad')}</option>
                    </select>

                    {/* Balance warning for selected item */}
                    {customer.subscription && (
                      <div className="mt-2">
                        {(() => {
                          const blockReason = getOrderTakingBlockReason();
                          if (blockReason) {
                            return (
                              <p className="text-sm font-medium text-red-600">
                                ⛔ {blockReason}
                              </p>
                            );
                          }
                          const balanceStatus = getBalanceStatus(itemType);
                          return (
                            <p className={`text-sm font-medium ${balanceStatus.color === 'red' ? 'text-red-600' :
                              balanceStatus.color === 'yellow' ? 'text-yellow-600' : 'text-green-600'
                              }`}>
                              {balanceStatus.message}
                            </p>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  <Button
                    onClick={handleAddOrder}
                    disabled={!canOrderItem(itemType)}
                    className={`w-full ${!canOrderItem(itemType) ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {(() => {
                      if (canOrderItem(itemType)) {
                        return t('admin.recordTaken').replace('{type}', locale === 'ar' ? (itemType === 'meal' ? 'وجبة' : 'سلطة') : itemType.charAt(0).toUpperCase() + itemType.slice(1));
                      }
                      const blockReason = getOrderTakingBlockReason();
                      if (blockReason) {
                        return t('admin.cannotOrder').replace('{reason}', blockReason);
                      }
                      return t('admin.cannotOrderInsufficient').replace('{type}', locale === 'ar' ? (itemType === 'meal' ? 'وجبة' : 'سلطة') : itemType.charAt(0).toUpperCase() + itemType.slice(1));
                    })()}
                  </Button>
                </div>
              )}

              {/* Recent Orders */}
              {orders.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-xl font-semibold mb-4">{t('admin.recentOrders')}</h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {orders.slice(0, 10).map((order) => (
                      <div key={order.id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                        <div>
                          <span className="font-medium">
                            {(order as any).customer_name || (order as any).customer?.name || t('admin.unknownCustomer')}
                          </span>
                          <span className="text-sm text-gray-500 ml-2">
                            📞 {(order as any).customer_phone || (order as any).customer?.phone || 'N/A'}
                          </span>
                          <span className="text-sm text-gray-500 ml-2">
                            • {order.item_type === 'meal' ? t('admin.meal') : t('admin.salad')}
                          </span>
                        </div>
                        <span className="text-sm text-gray-500">
                          {new Date(order.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
