'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { useLocale } from '@/hooks/useLocale';
import { usePolling } from '@/hooks/usePolling';
import { getLowBalanceThreshold } from '@/lib/subscriptions';
import { CustomerWithSubscription } from '@/types';

export default function UserPage() {
    const [customers, setCustomers] = useState<CustomerWithSubscription[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredCustomers, setFilteredCustomers] = useState<CustomerWithSubscription[]>([]);

    const { user } = useAuth();
    const { get } = useApi();
    const router = useRouter();
    const { t } = useLocale();
    const lowThreshold = getLowBalanceThreshold();

    useEffect(() => {
        // Check if user has 'user' role
        if (!user || user.role !== 'user') {
            router.push('/');
            return;
        }

        loadCustomers();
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
                alert(t('user.loadFailed'));
            }
        } catch (error) {
            console.error('Error loading customers:', error);
            alert(t('user.loadError'));
        } finally {
            setLoading(false);
        }
    };

    usePolling(() => loadCustomers(false), 60000);

    if (!user || user.role !== 'user') {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Navigation title={t('nav.customerView')} notificationsCustomers={customers} />

            <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">

                    {/* Header */}
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('user.title')}</h1>
                        <p className="text-gray-600">{t('user.subtitle')}</p>
                    </div>

                    {/* Search */}
                    <div className="mb-6">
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
                                            {t('user.balance')}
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
                                                        </div>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                            {t('common.noSubscription')}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {customer.subscription ? (
                                                        <div className="flex items-center space-x-3">
                                                            {customer.subscription.package.meals_count > 0 && (
                                                                <span className={`font-medium ${customer.subscription.remaining_meals <= 0 ? 'text-red-600' :
                                                                        customer.subscription.remaining_meals <= lowThreshold ? 'text-yellow-600' : 'text-green-600'
                                                                    }`}>
                                                                    🍽️ {customer.subscription.remaining_meals}
                                                                </span>
                                                            )}
                                                            {customer.subscription.package.salads_count > 0 && (
                                                                <span className={`font-medium ${customer.subscription.remaining_salads <= 0 ? 'text-red-600' :
                                                                        customer.subscription.remaining_salads <= lowThreshold ? 'text-yellow-600' : 'text-green-600'
                                                                    }`}>
                                                                    🥗 {customer.subscription.remaining_salads}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Info Box */}
                    <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-blue-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <h3 className="text-sm font-medium text-blue-800">{t('user.viewOnly')}</h3>
                                <div className="mt-2 text-sm text-blue-700">
                                    <p>{t('user.viewOnlyHint')}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
