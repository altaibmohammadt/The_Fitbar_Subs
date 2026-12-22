'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useLocale } from '@/hooks/useLocale';
import { usePolling } from '@/hooks/usePolling';
import { getLowBalanceThreshold } from '@/lib/subscriptions';
import { exportToExcel } from '@/lib/exportExcel';
import { CustomerWithSubscription } from '@/types';

export default function AdminReports() {
  const [orders, setOrders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [customers, setCustomers] = useState<CustomerWithSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    customer_phone: '',
    user_id: '',
    date_from: '',
    date_to: ''
  });
  
  const { user } = useAuth();
  const { get } = useApi();
  const router = useRouter();
  const { locale, t } = useLocale();
  const lowThreshold = getLowBalanceThreshold();

  useEffect(() => {
    // Check if user is admin
    if (!user || user.role !== 'admin') {
      router.push('/');
      return;
    }
    
    loadData();
  }, [user, router]);

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [ordersResponse, usersResponse, customersResponse] = await Promise.all([
        get('/api/orders'),
        get('/api/users'),
        get('/api/customers')
      ]);
      
      if (ordersResponse.success && ordersResponse.data) {
        setOrders(ordersResponse.data);
      }
      
      if (usersResponse.success && usersResponse.data) {
        setUsers(usersResponse.data);
      }

      if (customersResponse.success && customersResponse.data) {
        setCustomers(customersResponse.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  usePolling(() => loadData(false), 60000);

  const getSummary = () => {
    let activeSubs = 0;
    let lowBalance = 0;

    customers.forEach((customer) => {
      const sub = customer.subscription;
      if (!sub) return;
      activeSubs += 1;

      if (sub.remaining_meals <= lowThreshold || sub.remaining_salads <= lowThreshold) {
        lowBalance += 1;
      }
    });

    return {
      totalCustomers: customers.length,
      activeSubs,
      lowBalance,
      totalOrders: orders.length
    };
  };

  const applyFilters = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });
      
      const response = await get(`/api/orders?${queryParams.toString()}`);
      if (response.success && response.data) {
        setOrders(response.data);
      }
    } catch (error) {
      console.error('Error applying filters:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportOrdersToExcel = () => {
    if (orders.length === 0) return;

    const isArabic = locale === 'ar';
    const headers = isArabic
      ? ['اسم العميل', 'رقم الهاتف', 'التاريخ والوقت', 'نوع الصنف', 'بواسطة']
      : ['Customer Name', 'Phone Number', 'Date & Time', 'Item Type', 'Taken By'];

    const rows = orders.map((order) => [
      order.customer_name || '',
      order.customer_phone || '',
      new Date(order.created_at).toLocaleString(isArabic ? 'ar' : 'en'),
      order.item_type === 'meal'
        ? (isArabic ? 'وجبة' : 'Meal')
        : order.item_type === 'salad'
          ? (isArabic ? 'سلطة' : 'Salad')
          : order.item_type || '',
      order.user_name || ''
    ]);

    const dateStr = new Date().toISOString().split('T')[0];
    exportToExcel({
      filename: `orders-report-${dateStr}.xlsx`,
      sheetName: isArabic ? 'تقرير الطلبات' : 'Orders Report',
      headers,
      rows,
      colWidths: [26, 18, 24, 14, 20],
      rtl: isArabic
    });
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
      <Navigation title={t('reports.title')} notificationsCustomers={customers} />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-6 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-900">{t('reports.title')}</h1>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => router.push('/admin')}>
                {t('reports.backToDashboard')}
              </Button>
              <Button onClick={exportOrdersToExcel} disabled={orders.length === 0}>
                📊 {t('reports.exportExcel')}
              </Button>
            </div>
          </div>

          {/* Summary Cards */}
          {(() => {
            const summary = getSummary();
            const cards = [
              { label: t('reports.summary.totalCustomers'), value: summary.totalCustomers, color: 'bg-blue-100 text-blue-800' },
              { label: t('reports.summary.activeSubs'), value: summary.activeSubs, color: 'bg-green-100 text-green-800' },
              { label: t('reports.summary.lowBalance'), value: summary.lowBalance, color: 'bg-orange-100 text-orange-800' },
              { label: t('reports.summary.totalOrders'), value: summary.totalOrders, color: 'bg-purple-100 text-purple-800' }
            ];
            return (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {cards.map((card) => (
                  <div key={card.label} className="bg-white rounded-lg shadow-sm p-4">
                    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${card.color}`}>
                      {card.label}
                    </div>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{card.value}</p>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* Filters */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">{t('reports.filters')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input
                label={t('reports.customerPhone')}
                placeholder={t('reports.phonePlaceholder')}
                value={filters.customer_phone}
                onChange={(e) => setFilters(prev => ({ ...prev, customer_phone: e.target.value }))}
              />
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('reports.staffUser')}</label>
                <select
                  value={filters.user_id}
                  onChange={(e) => setFilters(prev => ({ ...prev, user_id: e.target.value }))}
                  className="input-field"
                >
                  <option value="">{t('reports.allUsers')}</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.role})
                    </option>
                  ))}
                </select>
              </div>
              
              <Input
                label={t('reports.dateFrom')}
                type="date"
                value={filters.date_from}
                onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
              />
              
              <Input
                label={t('reports.dateTo')}
                type="date"
                value={filters.date_to}
                onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
              />
            </div>
            
            <div className="mt-4">
              <Button onClick={applyFilters}>
                {t('reports.applyFilters')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setFilters({ customer_phone: '', user_id: '', date_from: '', date_to: '' });
                  loadData();
                }}
                className="ml-2"
              >
                {t('reports.clearFilters')}
              </Button>
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white shadow-sm rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('reports.colCustomer')}
                    </th>
                    <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('reports.colPhone')}
                    </th>
                    <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('reports.colDateTime')}
                    </th>
                    <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('reports.colItem')}
                    </th>
                    <th className="px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {t('reports.colTakenBy')}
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
                  ) : orders.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                        {t('reports.noOrders')}
                      </td>
                    </tr>
                  ) : (
                    orders.map((order) => (
                      <tr key={order.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {order.customer_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {order.customer_phone}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(order.created_at).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            order.item_type === 'meal' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {order.item_type === 'meal' ? t('admin.meal') : t('admin.salad')}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {order.user_name}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

