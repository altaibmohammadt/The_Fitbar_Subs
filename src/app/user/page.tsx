'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { CustomerWithSubscription } from '@/types';

export default function UserPage() {
    const [customers, setCustomers] = useState<CustomerWithSubscription[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredCustomers, setFilteredCustomers] = useState<CustomerWithSubscription[]>([]);

    const { user } = useAuth();
    const { get } = useApi();
    const router = useRouter();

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

    const loadCustomers = async () => {
        setLoading(true);
        try {
            const response = await get('/api/customers');
            if (response.success && response.data) {
                setCustomers(response.data);
            } else {
                console.error('Failed to load customers:', response.error);
                alert('Failed to load customers. Please try again.');
            }
        } catch (error) {
            console.error('Error loading customers:', error);
            alert('Error connecting to server. Please check your connection.');
        } finally {
            setLoading(false);
        }
    };

    if (!user || user.role !== 'user') {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Navigation title="Customer View" notificationsCustomers={customers} />

            <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">

                    {/* Header */}
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Customer List</h1>
                        <p className="text-gray-600">View customer information and balances</p>
                    </div>

                    {/* Search */}
                    <div className="mb-6">
                        <input
                            type="text"
                            placeholder="Search by name or phone..."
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
                                            Name
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Phone
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Created At
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Subscription
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            Balance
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
                                                {searchTerm ? 'No customers found matching your search.' : 'No customers found.'}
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
                                                        <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                            {customer.subscription.package.name}
                                                        </div>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                            No subscription
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {customer.subscription ? (
                                                        <div className="flex items-center space-x-3">
                                                            {customer.subscription.package.meals_count > 0 && (
                                                                <span className={`font-medium ${customer.subscription.remaining_meals <= 0 ? 'text-red-600' :
                                                                        customer.subscription.remaining_meals <= 2 ? 'text-yellow-600' : 'text-green-600'
                                                                    }`}>
                                                                    🍽️ {customer.subscription.remaining_meals}
                                                                </span>
                                                            )}
                                                            {customer.subscription.package.salads_count > 0 && (
                                                                <span className={`font-medium ${customer.subscription.remaining_salads <= 0 ? 'text-red-600' :
                                                                        customer.subscription.remaining_salads <= 2 ? 'text-yellow-600' : 'text-green-600'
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
                                <h3 className="text-sm font-medium text-blue-800">View-Only Access</h3>
                                <div className="mt-2 text-sm text-blue-700">
                                    <p>You have read-only access to customer information. To add, edit, or delete customers, please contact an administrator.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
