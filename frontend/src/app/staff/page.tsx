'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Customer, CustomerWithSubscription } from '@/types';

export default function StaffPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState<'phone' | 'name'>('phone');
  const [customer, setCustomer] = useState<CustomerWithSubscription | null>(null);
  const [loading, setLoading] = useState(false);
  const [itemType, setItemType] = useState<'meal' | 'salad'>('meal');
  const [activeTab, setActiveTab] = useState<'orders' | 'customers'>('orders');
  const [customers, setCustomers] = useState<CustomerWithSubscription[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState<CustomerWithSubscription[]>([]);

  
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
    // Check if user is staff
    if (!user || user.role !== 'staff') {
      router.push('/');
      return;
    }
  }, [user, router]);

  useEffect(() => {
    // Filter customers based on search term
    const filtered = customers.filter(customer =>
      customer.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
      customer.phone.includes(customerSearchTerm)
    );
    setFilteredCustomers(filtered);
  }, [customers, customerSearchTerm]);

  const loadCustomers = async () => {
    setLoadingCustomers(true);
    try {
      const response = await get('/api/customers');
      if (response.success && response.data) {
        setCustomers(response.data);
      }
    } catch (error) {
      console.error('Error loading customers:', error);
    } finally {
      setLoadingCustomers(false);
    }
  };

  const searchCustomer = async () => {
    if (!searchTerm.trim()) {
      alert('Please enter a search term');
      return;
    }

    if (searchType === 'phone' && !/^\d{10}$/.test(searchTerm)) {
      alert('Please enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);
    try {
      let response;
      
      if (searchType === 'phone') {
        // Direct phone number lookup
        response = await get(`/api/customers/${searchTerm}`);
      } else {
        // Search by name - get all customers and filter
        response = await get(`/api/customers?search=${encodeURIComponent(searchTerm)}`);
        
        if (response.success && response.data && response.data.length > 0) {
          // If multiple customers found, show selection
          if (response.data.length === 1) {
            // Single customer found
            response = { success: true, data: response.data[0] };
          } else {
            // Multiple customers - let user select
            const customerNames = response.data.map((c: CustomerWithSubscription) => `${c.name} (${c.phone})`).join('\n');
            const selectedName = prompt(`Multiple customers found:\n${customerNames}\n\nEnter the exact customer name to select:`);
            
            if (selectedName) {
              const selectedCustomer = response.data.find((c: CustomerWithSubscription) => 
                c.name.toLowerCase() === selectedName.toLowerCase()
              );
              if (selectedCustomer) {
                response = { success: true, data: selectedCustomer };
              } else {
                alert('Customer not found with that name');
                setLoading(false);
                return;
              }
            } else {
              setLoading(false);
              return;
            }
          }
        }
      }
      
      if (response.success && response.data) {
        setCustomer(response.data);
      } else {
        setCustomer(null);
        alert('Customer not found. Please contact an administrator to add new customers.');
      }
    } catch (error) {
      alert('Error searching for customer');
    } finally {
      setLoading(false);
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
        setSearchTerm('');
        setItemType('meal');
      } else {
        alert(response.error || 'Failed to record order');
      }
    } catch (error) {
      alert('Error recording order');
    }
  };

  const renderTabButton = (tab: 'orders' | 'customers', label: string, icon: string) => (
    <button
      onClick={() => {
        setActiveTab(tab);
        if (tab === 'customers') {
          loadCustomers();
        }
      }}
      className={`px-6 py-3 text-sm font-medium rounded-lg transition-colors ${
        activeTab === tab
          ? 'bg-primary text-white'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
    >
      {icon} {label}
    </button>
  );

  if (!user || user.role !== 'staff') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation title="Staff Page" />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Staff Dashboard</h1>
            <p className="text-gray-600">Take orders or view customer information</p>
          </div>

          {/* Tab Navigation */}
          <div className="mb-6 flex space-x-2 border-b border-gray-200">
            {renderTabButton('orders', 'Take Orders', '🛒')}
            {renderTabButton('customers', 'View Customers', '👥')}
          </div>

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Take Customer Order</h2>
                <p className="text-gray-600">Search for a customer to record their meal/salad order</p>
              </div>

              {/* Search Section */}
              <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                <h2 className="text-xl font-semibold mb-4">Search Customer</h2>
                <div className="space-y-4">
                  {/* Search Type Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Search by:</label>
                    <div className="flex gap-4">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          value="phone"
                          checked={searchType === 'phone'}
                          onChange={(e) => setSearchType(e.target.value as 'phone' | 'name')}
                          className="mr-2"
                        />
                        Phone Number
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          value="name"
                          checked={searchType === 'name'}
                          onChange={(e) => setSearchType(e.target.value as 'phone' | 'name')}
                          className="mr-2"
                        />
                        Customer Name
                      </label>
                    </div>
                  </div>
                  
                  {/* Search Input */}
                  <div className="flex gap-4 items-end">
                    <div className="flex-1">
                      <Input
                        label={searchType === 'phone' ? 'Phone Number' : 'Customer Name'}
                        type={searchType === 'phone' ? 'tel' : 'text'}
                        inputMode={searchType === 'phone' ? 'numeric' : 'text'}
                        pattern={searchType === 'phone' ? '\\d{10}' : undefined}
                        placeholder={
                          searchType === 'phone' 
                            ? 'Enter 10-digit phone number' 
                            : 'Enter customer name'
                        }
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <Button onClick={searchCustomer} disabled={loading}>
                      {loading ? 'Searching...' : 'Search'}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Customer Found - Order Section */}
              {customer && (
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                  <h2 className="text-xl font-semibold mb-4 text-green-600">Customer Found</h2>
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
                      <h3 className="text-lg font-semibold mb-3">Current Balance</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center justify-between p-3 bg-white rounded border">
                          <span className="font-medium">🍽️ Meals:</span>
                          <div className="text-right">
                            <span className={`font-bold ${
                              customer.subscription.remaining_meals <= 0 ? 'text-red-600' :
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
                            <span className={`font-bold ${
                              customer.subscription.remaining_salads <= 0 ? 'text-red-600' :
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
                            <p className={`text-sm font-medium ${
                              balanceStatus.color === 'red' ? 'text-red-600' :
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
                    className={!canOrderItem(itemType) ? 'opacity-50 cursor-not-allowed' : ''}
                  >
                    {!canOrderItem(itemType) 
                      ? `Cannot Order ${itemType.charAt(0).toUpperCase() + itemType.slice(1)} (Insufficient Balance)`
                      : `Record ${itemType.charAt(0).toUpperCase() + itemType.slice(1)} Taken`
                    }
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Customers View Tab */}
          {activeTab === 'customers' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Customer List</h2>
              </div>

              {/* Search */}
              <div>
                <input
                  type="text"
                  placeholder="Search by name or phone..."
                  value={customerSearchTerm}
                  onChange={(e) => setCustomerSearchTerm(e.target.value)}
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
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {loadingCustomers ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-4 text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                          </td>
                        </tr>
                      ) : filteredCustomers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                            {customerSearchTerm ? 'No customers found matching your search.' : 'No customers found.'}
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
                                    <span className={`font-medium ${
                                      customer.subscription.remaining_meals <= 0 ? 'text-red-600' :
                                      customer.subscription.remaining_meals <= 2 ? 'text-yellow-600' : 'text-green-600'
                                    }`}>
                                      🍽️ {customer.subscription.remaining_meals}
                                    </span>
                                    <span className={`font-medium ${
                                      customer.subscription.remaining_salads <= 0 ? 'text-red-600' :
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

