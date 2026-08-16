'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { Navigation } from '@/components/Navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { SubscriptionAlerts } from '@/components/SubscriptionAlerts';
import { isOrderTakingEnabled, getOrderTakingDisabledReason } from '@/lib/subscriptions';
import { Customer, CustomerWithSubscription } from '@/types';

export default function StaffPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchType, setSearchType] = useState<'phone' | 'name'>('phone');
  const [customer, setCustomer] = useState<CustomerWithSubscription | null>(null);
  const [loading, setLoading] = useState(false);
  const [itemType, setItemType] = useState<'meal' | 'salad'>('meal');
  const [customers, setCustomers] = useState<CustomerWithSubscription[]>([]);

  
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
    if (!isOrderTakingEnabled(customer.subscription.end_date, customer.subscription.taking_orders)) return false;
    return type === 'meal' ? customer.subscription.remaining_meals > 0 : customer.subscription.remaining_salads > 0;
  };

  const getOrderTakingBlockReason = () => {
    if (!customer?.subscription) return null;
    return getOrderTakingDisabledReason(customer.subscription.end_date, customer.subscription.taking_orders);
  };

  useEffect(() => {
    // Check if user is staff
    if (!user || user.role !== 'staff') {
      router.push('/');
      return;
    }

    // Load all customers in the background for expiry notifications
    const loadCustomers = async () => {
      try {
        const response = await get('/api/customers');
        if (response.success && response.data) {
          setCustomers(response.data);
        }
      } catch (error) {
        console.error('Error loading customers for notifications:', error);
      }
    };
    loadCustomers();
  }, [user, router]);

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



  if (!user || user.role !== 'staff') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation title="Staff Page" notificationsCustomers={customers} />
      
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Customer Service</h1>
            <p className="text-gray-600">Search for a customer to record an order</p>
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

          {/* Subscription expiry notifications */}
          <SubscriptionAlerts customers={customers} />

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
                  <div className="mt-1 text-sm">
                    {customer.subscription.end_date ? (() => {
                      const days = Math.ceil((new Date(customer.subscription.end_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
                      if (days < 0) {
                        return <span className="text-red-600 font-medium">⛔ Subscription expired on {new Date(customer.subscription.end_date).toLocaleDateString()}</span>;
                      }
                      if (days <= 7) {
                        return <span className="text-yellow-600 font-medium">⚠️ Subscription expires in {days} day{days === 1 ? '' : 's'} ({new Date(customer.subscription.end_date).toLocaleDateString()})</span>;
                      }
                      return <span className="text-gray-600">Expires {new Date(customer.subscription.end_date).toLocaleDateString()}</span>;
                    })() : (
                      <span className="text-gray-400">No expiry date set</span>
                    )}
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
                {(() => {
                  if (canOrderItem(itemType)) {
                    return `Record ${itemType.charAt(0).toUpperCase() + itemType.slice(1)} Taken`;
                  }
                  const blockReason = getOrderTakingBlockReason();
                  if (blockReason) {
                    return `Cannot Order — ${blockReason}`;
                  }
                  return `Cannot Order ${itemType.charAt(0).toUpperCase() + itemType.slice(1)} (Insufficient Balance)`;
                })()}
              </Button>
            </div>
          )}


        </div>
      </div>
    </div>
  );
}

