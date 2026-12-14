// Shared subscription helpers used by both server and client code.

export const DEFAULT_LOW_BALANCE_THRESHOLD = 2;

export const getLowBalanceThreshold = (): number => {
  const fromEnv = Number(
    process.env.NEXT_PUBLIC_SUBSCRIPTION_LOW_BALANCE_THRESHOLD || process.env.SUBSCRIPTION_LOW_BALANCE_THRESHOLD
  );
  return Number.isFinite(fromEnv) && fromEnv > 0 ? fromEnv : DEFAULT_LOW_BALANCE_THRESHOLD;
};

// Order-taking eligibility.
// taking_orders: false = admin blocks, true or null/undefined = allowed.
export const isOrderTakingEnabled = (
  takingOrders: boolean | null | undefined
): boolean => {
  return takingOrders !== false;
};

export const getOrderTakingDisabledReason = (
  takingOrders: boolean | null | undefined
): string | null => {
  if (takingOrders === false) return 'Order taking is disabled for this customer';
  return null;
};

// Notifications built from subscription state (low balance).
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

    const { remaining_meals, remaining_salads } = customer.subscription;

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
