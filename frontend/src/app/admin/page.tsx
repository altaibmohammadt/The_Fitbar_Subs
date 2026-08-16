git rebase --abort'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Customer, CustomerWithSubscription, Order } from '@/types';

export default function AdminDashboard() {
  const [customers, setCustomers] = useState<CustomerWithSubscription[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState<CustomerWithSubscription[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'customers' | 'orders' | 'users'>('dashboard');
  
  // Order taking state
  const [searchPhone, setSearchPhone] = useState('');
  const [customer, setCustomer] = useState<CustomerWithSubscription | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [itemType, setItemType] = useState<'meal' | 'salad'>('meal');

  const { user } = useAuth();
  const { get, post } = useApi();
  const router = useRouter();

  // Helper functions for balance checking
  const getBalanceStatus = (type: 'meal' | 'salad') => {
    if (!customer?.subscription) {
      return { status: 'no-subscription', message: 'No active subscription', color: 'red' };
    }

    const remaining = type === 'meal' ? customer.subscription.remaining_meals : customer.subscription.remaining_salads;

    if (remaining <= 0) {
      return { status: 'zero', message: `No ${type}s remaining`, color: 'red' };
    } else if (remaining <= 2) {
      return { status: 'low', message: `Low balance: only ${remaining} ${type}${remaining === 1 ? '' : 's'} remaining`, color: 'yellow' };
    } else {
      return { status: 'sufficient', message: `${remaining} ${type}${remaining === 1 ? '' : 's'} remaining`, color: 'green' };
    }
  };

  const canOrderItem = (type: 'meal' | 'salad') => {
    if (!customer?.subscription) return false;
    return type === 'meal' ? customer.subscription.remaining_meals > 0 : customer.subscription.remaining_salads > 0;
  };

  useEffect(() => {
    // Check if user is admin
    if (!user || user.role !== 'admin') {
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

  const loadUsers = async () => {
    try {
      const response = await get('/api/users');
      if (response.success && response.data) {
        setUsers(response.data);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const searchCustomer = async () => {
    if (!searchPhone || !/^\d{10}$/.test(searchPhone)) {
      alert('Please enter a valid 10-digit phone number');
      return;
    }

    setLoadingOrder(true);
    try {
      const response = await get(`/api/customers/${searchPhone}`);
      if (response.success && response.data) {
        setCustomer(response.data);
      } else {
        setCustomer(null);
        alert('Customer not found');
      }
    } catch (error) {
      alert('Error searching for customer');
    } finally {
      setLoadingOrder(false);
    }
  };

  const handleAddOrder = async () => {
    if (!customer) return;

    // Check if customer can order the selected item
    if (!canOrderItem(itemType)) {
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
        alert('Order recorded successfully!');
        setCustomer(null);
        setSearchPhone('');
        setItemType('meal');
        loadOrders(); // Refresh orders list
      } else {
        alert(response.error || 'Failed to record order');
      }
    } catch (error) {
      alert('Error recording order');
    }
  };

  const handleDeleteCustomer = async (phone: string) => {
    if (!confirm('Are you sure you want to delete this customer? This action cannot be undone.')) {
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
        alert('Customer deleted successfully');
      } else {
        alert(result.error || 'Failed to delete customer');
      }
    } catch (error) {
      console.error('Error deleting customer:', error);
      alert('Error connecting to server. Please try again.');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success) {
        setUsers(prev => prev.filter(user => user.id !== id));
        alert('User deleted successfully');
      } else {
        alert(result.error || 'Failed to delete user');
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Error connecting to server. Please try again.');
    }
  };

  const renderTabButton = (tab: 'dashboard' | 'customers' | 'orders' | 'users', label: string) => (
    <button
      onClick={() => {
        setActiveTab(tab);
        if (tab === 'users') {
          loadUsers();
        }
      }}
      className={`px-6 py-3 text-sm font-medium rounded-lg transition-colors ${activeTab === tab
          ? 'bg-primary text-white'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
        }`}
    >
      {label}
    </button>
  );

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation title="Admin Dashboard" />

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
            <p className="text-gray-600">Manage customers, take orders, and view reports</p>
          </div>

          {/* Tab Navigation */}
          <div className="mb-6 flex space-x-2 border-b border-gray-200">
            {renderTabButton('dashboard', '📊 Dashboard')}
            {renderTabButton('customers', '👥 Customers')}
            {renderTabButton('orders', '🛒 Take Orders')}
            {renderTabButton('users', '👤 Users')}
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
                      <h3 className="text-lg font-medium text-gray-900">Total Customers</h3>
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
                      <h3 className="text-lg font-medium text-gray-900">Total Orders</h3>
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
                      <h3 className="text-lg font-medium text-gray-900">Today's Orders</h3>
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
                <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Button onClick={() => setActiveTab('orders')} className="w-full">
                    Take Order
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => router.push('/admin/customers/new')}
                    className="w-full"
                  >
                    Add Customer
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => router.push('/admin/packages')}
                    className="w-full"
                  >
                    Manage Packages
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => router.push('/admin/reports')}
                    className="w-full"
                  >
                    View Reports
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Customers Tab */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Customer Management</h2>
                <div className="space-x-2">
                  <Button onClick={() => router.push('/admin/customers/new')}>
                    Add New Customer
                  </Button>
                </div>
              </div>

              {/* Search */}
              <div>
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
                          Actions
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
                                <div className="space-y-1">
                                  <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                    {customer.subscription.package.name}
                                  </div>
                                  <div className="flex items-center space-x-2 text-xs">
                                    <span className={`font-medium ${customer.subscription.remaining_meals <= 0 ? 'text-red-600' :
                                        customer.subscription.remaining_meals <= 2 ? 'text-yellow-600' : 'text-green-600'
                                      }`}>
                                      🍽️ {customer.subscription.remaining_meals}
                                    </span>
                                    <span className={`font-medium ${customer.subscription.remaining_salads <= 0 ? 'text-red-600' :
                                        customer.subscription.remaining_salads <= 2 ? 'text-yellow-600' : 'text-green-600'
                                      }`}>
                                      🥗 {customer.subscription.remaining_salads}
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                  No subscription
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                              <Button
                                size="sm"
                                onClick={() => router.push(`/admin/customers/edit?phone=${customer.phone}`)}
                              >
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleDeleteCustomer(customer.phone)}
                              >
                                Delete
                              </Button>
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
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Take Customer Order</h2>
                <p className="text-gray-600">Search for a customer to record their meal/salad order</p>
              </div>

              {/* Search Section */}
              <div className="bg-white rounded-lg shadow-sm p-6 max-w-2xl mx-auto">
                <h3 className="text-xl font-semibold mb-4">Search Customer</h3>
                <div className="flex gap-4 items-end">
                  <div className="flex-1">
                    <Input
                      label="Phone Number"
                      type="tel"
                      inputMode="numeric"
                      pattern="\d{10}"
                      placeholder="Enter 10-digit phone number"
                      value={searchPhone}
                      onChange={(e) => setSearchPhone(e.target.value)}
                    />
                  </div>
                  <Button onClick={searchCustomer} disabled={loadingOrder}>
                    {loadingOrder ? 'Searching...' : 'Search'}
                  </Button>
                </div>
              </div>

              {/* Customer Found - Order Section */}
              {customer && (
                <div className="bg-white rounded-lg shadow-sm p-6 max-w-2xl mx-auto">
                  <h3 className="text-xl font-semibold mb-4 text-green-600">Customer Found</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Name</label>
                      <p className="text-lg font-semibold">{customer.name}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Phone</label>
                      <p className="text-lg">{customer.phone}</p>
                    </div>
                  </div>

                  {/* Balance Information */}
                  {customer.subscription ? (
                    <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-lg font-semibold mb-3">Current Balance</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center justify-between p-3 bg-white rounded border">
                          <span className="font-medium">🍽️ Meals:</span>
                          <div className="text-right">
                            <span className={`font-bold ${customer.subscription.remaining_meals <= 0 ? 'text-red-600' :
                                customer.subscription.remaining_meals <= 2 ? 'text-yellow-600' : 'text-green-600'
                              }`}>
                              {customer.subscription.remaining_meals}
                            </span>
                            <span className="text-sm text-gray-500 ml-1">remaining</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-white rounded border">
                          <span className="font-medium">🥗 Salads:</span>
                          <div className="text-right">
                            <span className={`font-bold ${customer.subscription.remaining_salads <= 0 ? 'text-red-600' :
                                customer.subscription.remaining_salads <= 2 ? 'text-yellow-600' : 'text-green-600'
                              }`}>
                              {customer.subscription.remaining_salads}
                            </span>
                            <span className="text-sm text-gray-500 ml-1">remaining</span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 text-sm text-gray-600">
                        Package: <span className="font-medium">{customer.subscription.package.name}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-700 font-medium">No active subscription found for this customer</p>
                    </div>
                  )}

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Item Type</label>
                    <select
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value as 'meal' | 'salad')}
                      className="input-field max-w-xs"
                    >
                      <option value="meal">🍽️ Meal</option>
                      <option value="salad">🥗 Salad</option>
                    </select>

                    {/* Balance warning for selected item */}
                    {customer.subscription && (
                      <div className="mt-2">
                        {(() => {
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
                    {!canOrderItem(itemType)
                      ? `Cannot Order ${itemType.charAt(0).toUpperCase() + itemType.slice(1)} (Insufficient Balance)`
                      : `Record ${itemType.charAt(0).toUpperCase() + itemType.slice(1)} Taken`
                    }
                  </Button>
                </div>
              )}

              {/* Recent Orders */}
              {orders.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-xl font-semibold mb-4">Recent Orders</h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {orders.slice(0, 10).map((order) => (
                      <div key={order.id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                        <div>
                          <span className="font-medium">
                            {(order as any).customer_name || (order as any).customer?.name || 'Unknown Customer'}
                          </span>
                          <span className="text-sm text-gray-500 ml-2">
                            📞 {(order as any).customer_phone || (order as any).customer?.phone || 'N/A'}
                          </span>
                          <span className="text-sm text-gray-500 ml-2">
                            • {order.item_type === 'meal' ? '🍽️ Meal' : '🥗 Salad'}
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

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
                <div className="space-x-2">
                  <Button onClick={() => router.push('/admin/users/new')}>
                    Add New User
                  </Button>
                </div>
              </div>

              {/* Users Table */}
              <div className="bg-white shadow-sm rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Username
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Role
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Created At
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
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
                      ) : users.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                            No users found.
                          </td>
                        </tr>
                      ) : (
                        users.map((userItem) => (
                          <tr key={userItem.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {userItem.name}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {userItem.username}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                userItem.role === 'admin' 
                                  ? 'bg-purple-100 text-purple-800' 
                                  : userItem.role === 'staff'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-gray-100 text-gray-800'
                              }`}>
                                {userItem.role === 'admin' ? '👑 Admin' : userItem.role === 'staff' ? '👤 Staff' : '👥 User'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(userItem.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleDeleteUser(userItem.id)}
                                disabled={userItem.id === user?.id}
                                title={userItem.id === user?.id ? "You cannot delete your own account" : "Delete user"}
                              >
                                Delete
                              </Button>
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
        </div>
      </div>
    </div>
  );
}
