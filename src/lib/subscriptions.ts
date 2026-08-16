// Shared subscription expiry helpers used by both server and client code.

export const DEFAULT_SUBSCRIPTION_DURATION_DAYS = 60;
export const SUBSCRIPTION_EXPIRY_WARNING_DAYS = 7;
export const DEFAULT_LOW_BALANCE_THRESHOLD = 2;

export type SubscriptionExpiryStatus = 'active' | 'expiring_soon' | 'expired' | 'no_expiry';

export const getSubscriptionDurationDays = (): number => {
  const fromEnv = Number(process.env.SUBSCRIPTION_DURATION_DAYS);
  return Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : DEFAULT_SUBSCRIPTION_DURATION_DAYS;
};

export const getLowBalanceThreshold = (): number => {
  const fromEnv = Number(
    process.env.NEXT_PUBLIC_SUBSCRIPTION_LOW_BALANCE_THRESHOLD || process.env.SUBSCRIPTION_LOW_BALANCE_THRESHOLD
  );
  return Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : DEFAULT_LOW_BALANCE_THRESHOLD;
};

export const getSubscriptionEndDate = (
  startDate: Date = new Date(),
  durationDays: number = getSubscriptionDurationDays()
): Date => {
  const end = new Date(startDate);
  end.setDate(end.getDate() + durationDays);
  return end;
};

// Renewal keeps any remaining time when the subscription is still active,
// otherwise it starts counting from today.
export const getRenewalEndDate = (
  currentEndDate: string | Date | null | undefined,
  durationDays: number = getSubscriptionDurationDays()
): Date => {
  const base = currentEndDate ? new Date(currentEndDate) : new Date();
  if (!currentEndDate || base.getTime() < Date.now()) {
    return getSubscriptionEndDate(new Date(), durationDays);
  }
  return getSubscriptionEndDate(base, durationDays);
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
export const LOW_BALANCE_THRESHOLD = DEFAULT_LOW_BALANCE_THRESHOLD;

export type SubscriptionNotificationTone = 'red' | 'yellow' | 'gray';

export interface SubscriptionNotificationItem {
  id: string;
  title: string;
  detail?: string;
  tone: SubscriptionNotificationTone;
}

export type NotificationLocale = 'en' | 'ar';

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
  customers: NotificationCustomerInput[],
  locale: NotificationLocale = 'en'
): SubscriptionNotificationItem[] => {
  const items: SubscriptionNotificationItem[] = [];
  const threshold = getLowBalanceThreshold();

  const mealWord = (count: number): string => {
    if (locale === 'ar') return count === 1 ? 'وجبة' : count === 2 ? 'وجبتان' : `${count} وجبات`;
    return `${count} meal${count === 1 ? '' : 's'}`;
  };

  const saladWord = (count: number): string => {
    if (locale === 'ar') return count === 1 ? 'سلطة' : count === 2 ? 'سلطتان' : `${count} سلطات`;
    return `${count} salad${count === 1 ? '' : 's'}`;
  };

  const joinAnd = (parts: string[]): string => {
    if (locale === 'ar') return parts.join(' و ');
    return parts.join(' and ');
  };

  customers.forEach((customer) => {
    if (!customer.subscription) return;

    const { remaining_meals, remaining_salads, end_date } = customer.subscription;
    const expiryStatus = getSubscriptionExpiryStatus(end_date);

    if (expiryStatus === 'expired') {
      items.push({
        id: `${customer.id}-expired`,
        title:
          locale === 'ar'
            ? `انتهى اشتراك ${customer.name}`
            : `${customer.name}'s subscription expired`,
        detail: end_date
          ? `${locale === 'ar' ? 'انتهى في' : 'Expired'} ${formatExpiryDate(end_date)}`
          : undefined,
        tone: 'red',
      });
    } else if (expiryStatus === 'expiring_soon') {
      items.push({
        id: `${customer.id}-expiring`,
        title:
          locale === 'ar'
            ? `يقترب انتهاء اشتراك ${customer.name}`
            : `${customer.name}'s subscription ends soon`,
        detail: end_date
          ? `${locale === 'ar' ? 'ينتهي في' : 'Expires'} ${formatExpiryDate(end_date)}`
          : undefined,
        tone: 'yellow',
      });
    }

    const lowBalanceParts: string[] = [];
    if (remaining_meals <= threshold) {
      lowBalanceParts.push(mealWord(remaining_meals));
    }
    if (remaining_salads <= threshold) {
      lowBalanceParts.push(saladWord(remaining_salads));
    }
    if (lowBalanceParts.length > 0) {
      items.push({
        id: `${customer.id}-balance`,
        title:
          locale === 'ar'
            ? `رصيد ${customer.name} منخفض`
            : `${customer.name} — low balance`,
        detail: `${joinAnd(lowBalanceParts)} ${locale === 'ar' ? 'متبقي' : 'left'}`,
        tone: 'red',
      });
    }
  });

  return items;
};
