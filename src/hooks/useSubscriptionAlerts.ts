'use client';

import { useMemo } from 'react';
import { CustomerWithSubscription } from '@/types';
import {
  getDaysUntilExpiry,
  isSubscriptionExpired,
  isSubscriptionExpiringSoon,
} from '@/lib/subscriptions';

export interface SubscriptionAlertCustomer extends CustomerWithSubscription {
  daysUntilExpiry: number | null;
}

export interface SubscriptionAlertsResult {
  expiringSoon: SubscriptionAlertCustomer[];
  expired: SubscriptionAlertCustomer[];
}

export const useSubscriptionAlerts = (customers: CustomerWithSubscription[]): SubscriptionAlertsResult => {
  return useMemo(() => {
    const expiringSoon: SubscriptionAlertCustomer[] = [];
    const expired: SubscriptionAlertCustomer[] = [];

    customers.forEach((customer) => {
      if (!customer.subscription?.end_date) return;
      const daysUntilExpiry = getDaysUntilExpiry(customer.subscription.end_date);

      if (isSubscriptionExpired(customer.subscription.end_date)) {
        expired.push({ ...customer, daysUntilExpiry });
      } else if (isSubscriptionExpiringSoon(customer.subscription.end_date)) {
        expiringSoon.push({ ...customer, daysUntilExpiry });
      }
    });

    return { expiringSoon, expired };
  }, [customers]);
};
