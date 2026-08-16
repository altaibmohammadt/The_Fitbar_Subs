// Shared subscription expiry helpers used by both server and client code.

export const DEFAULT_SUBSCRIPTION_DURATION_DAYS = 60;
export const SUBSCRIPTION_EXPIRY_WARNING_DAYS = 7;

export type SubscriptionExpiryStatus = 'active' | 'expiring_soon' | 'expired' | 'no_expiry';

export const getSubscriptionDurationDays = (): number => {
  const fromEnv = Number(process.env.SUBSCRIPTION_DURATION_DAYS);
  return Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : DEFAULT_SUBSCRIPTION_DURATION_DAYS;
};

export const getSubscriptionEndDate = (
  startDate: Date = new Date(),
  durationDays: number = getSubscriptionDurationDays()
): Date => {
  const end = new Date(startDate);
  end.setDate(end.getDate() + durationDays);
  return end;
};

export const getDaysUntilExpiry = (endDate: string | Date | null | undefined): number | null => {
  if (!endDate) return null;
  const end = new Date(endDate);
  const now = new Date();
  return Math.ceil((end.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
};

export const getSubscriptionExpiryStatus = (endDate: string | Date | null | undefined): SubscriptionExpiryStatus => {
  if (!endDate) return 'no_expiry';
  const days = getDaysUntilExpiry(endDate);
  if (days === null) return 'no_expiry';
  if (days < 0) return 'expired';
  if (days <= SUBSCRIPTION_EXPIRY_WARNING_DAYS) return 'expiring_soon';
  return 'active';
};

export const isSubscriptionExpired = (endDate: string | Date | null | undefined): boolean => {
  return getSubscriptionExpiryStatus(endDate) === 'expired';
};

export const isSubscriptionExpiringSoon = (endDate: string | Date | null | undefined): boolean => {
  return getSubscriptionExpiryStatus(endDate) === 'expiring_soon';
};

export const formatExpiryDate = (endDate: string | Date | null | undefined): string => {
  if (!endDate) return '';
  return new Date(endDate).toLocaleDateString();
};

// Order-taking eligibility.
// taking_orders tri-state: null = auto (follow expiry), true = admin allows, false = admin blocks.
export const isOrderTakingEnabled = (
  endDate: string | Date | null | undefined,
  takingOrders: boolean | null | undefined
): boolean => {
  if (takingOrders === false) return false;
  if (takingOrders === true) return true;
  return getSubscriptionExpiryStatus(endDate) !== 'expired';
};

export const getOrderTakingDisabledReason = (
  endDate: string | Date | null | undefined,
  takingOrders: boolean | null | undefined
): string | null => {
  if (takingOrders === false) return 'Order taking is disabled for this customer';
  if (isOrderTakingEnabled(endDate, takingOrders)) return null;
  return 'Subscription has expired';
};

// Notifications built from subscription state (low balance + expiry).
export const LOW_BALANCE_THRESHOLD = 2;

export interface SubscriptionNotificationItem {
  id: string;
  title: string;
  detail?: string;
  tone: 'red' | 'yellow' | 'gray';
}

interface NotificationCustomerInput {
  id: string;
  name: string;
  subscription?: {
    remaining_meals: number;
    remaining_salads: number;
    end_date?: string | Date | null;
  } | null;
}

export const buildSubscriptionNotifications = (
  customers: NotificationCustomerInput[]
): SubscriptionNotificationItem[] => {
  const items: SubscriptionNotificationItem[] = [];

  customers.forEach((customer) => {
    if (!customer.subscription) return;

    const { remaining_meals, remaining_salads, end_date } = customer.subscription;
    const expiryStatus = getSubscriptionExpiryStatus(end_date);

    if (expiryStatus === 'expired') {
      items.push({
        id: `${customer.id}-expired`,
        title: `${customer.name}'s subscription expired`,
        detail: end_date ? `Expired ${formatExpiryDate(end_date)}` : undefined,
        tone: 'red',
      });
    } else if (expiryStatus === 'expiring_soon') {
      items.push({
        id: `${customer.id}-expiring`,
        title: `${customer.name}'s subscription ends soon`,
        detail: end_date ? `Expires ${formatExpiryDate(end_date)}` : undefined,
        tone: 'yellow',
      });
    }

    const lowBalanceParts: string[] = [];
    if (remaining_meals <= LOW_BALANCE_THRESHOLD) {
      lowBalanceParts.push(`${remaining_meals} meal${remaining_meals === 1 ? '' : 's'}`);
    }
    if (remaining_salads <= LOW_BALANCE_THRESHOLD) {
      lowBalanceParts.push(`${remaining_salads} salad${remaining_salads === 1 ? '' : 's'}`);
    }
    if (lowBalanceParts.length > 0) {
      items.push({
        id: `${customer.id}-balance`,
        title: `${customer.name} — low balance`,
        detail: `${lowBalanceParts.join(' and ')} left`,
        tone: 'red',
      });
    }
  });

  return items;
};
