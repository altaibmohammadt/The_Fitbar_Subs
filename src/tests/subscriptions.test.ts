import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUBSCRIPTION_DURATION_DAYS,
  SUBSCRIPTION_EXPIRY_WARNING_DAYS,
  getDaysUntilExpiry,
  getSubscriptionEndDate,
  getRenewalEndDate,
  getSubscriptionExpiryStatus,
  isSubscriptionExpired,
  isSubscriptionExpiringSoon,
  isOrderTakingEnabled,
  getOrderTakingDisabledReason,
  formatExpiryDate,
  buildSubscriptionNotifications,
} from '../lib/subscriptions';

const daysInMs = (days: number) => days * 24 * 60 * 60 * 1000;

const dateDaysFromNow = (days: number): Date => new Date(Date.now() + daysInMs(days));

test('getSubscriptionEndDate returns a date in the future by the default duration', () => {
  const start = new Date('2026-01-01T00:00:00.000Z');
  const end = getSubscriptionEndDate(start);
  const diffDays = (end.getTime() - start.getTime()) / daysInMs(1);
  assert.equal(diffDays, DEFAULT_SUBSCRIPTION_DURATION_DAYS);
});

test('getSubscriptionEndDate respects a custom duration', () => {
  const start = new Date('2026-01-01T00:00:00.000Z');
  const end = getSubscriptionEndDate(start, 14);
  const diffDays = (end.getTime() - start.getTime()) / daysInMs(1);
  assert.equal(diffDays, 14);
});

test('getRenewalEndDate extends an active subscription from its current end date', () => {
  const currentEnd = dateDaysFromNow(10);
  const renewed = getRenewalEndDate(currentEnd);
  const diffDays = (renewed.getTime() - currentEnd.getTime()) / daysInMs(1);
  assert.equal(diffDays, DEFAULT_SUBSCRIPTION_DURATION_DAYS);
});

test('getRenewalEndDate starts from today when the subscription already expired', () => {
  const renewed = getRenewalEndDate(dateDaysFromNow(-5));
  const diffDays = (renewed.getTime() - Date.now()) / daysInMs(1);
  assert.ok(diffDays >= DEFAULT_SUBSCRIPTION_DURATION_DAYS - 1 && diffDays <= DEFAULT_SUBSCRIPTION_DURATION_DAYS);
});

test('getRenewalEndDate starts from today when there is no end date', () => {
  const renewed = getRenewalEndDate(null);
  const diffDays = (renewed.getTime() - Date.now()) / daysInMs(1);
  assert.ok(diffDays >= DEFAULT_SUBSCRIPTION_DURATION_DAYS - 1 && diffDays <= DEFAULT_SUBSCRIPTION_DURATION_DAYS);
});

test('getDaysUntilExpiry returns null when no end date', () => {
  assert.equal(getDaysUntilExpiry(null), null);
  assert.equal(getDaysUntilExpiry(undefined), null);
});

test('getDaysUntilExpiry returns a positive number for future dates', () => {
  const future = dateDaysFromNow(10);
  const days = getDaysUntilExpiry(future);
  assert.ok(days !== null && days >= 9 && days <= 10);
});

test('getDaysUntilExpiry returns a negative number for past dates', () => {
  const past = dateDaysFromNow(-3);
  const days = getDaysUntilExpiry(past);
  assert.ok(days !== null && days < 0);
});

test('getSubscriptionExpiryStatus returns no_expiry for missing end date', () => {
  assert.equal(getSubscriptionExpiryStatus(null), 'no_expiry');
  assert.equal(getSubscriptionExpiryStatus(undefined), 'no_expiry');
});

test('getSubscriptionExpiryStatus returns expired for a past end date', () => {
  assert.equal(getSubscriptionExpiryStatus(dateDaysFromNow(-1)), 'expired');
});

test('getSubscriptionExpiryStatus returns expiring_soon within the warning window', () => {
  assert.equal(getSubscriptionExpiryStatus(dateDaysFromNow(SUBSCRIPTION_EXPIRY_WARNING_DAYS)), 'expiring_soon');
  assert.equal(getSubscriptionExpiryStatus(dateDaysFromNow(0)), 'expiring_soon');
});

test('getSubscriptionExpiryStatus returns active beyond the warning window', () => {
  assert.equal(getSubscriptionExpiryStatus(dateDaysFromNow(SUBSCRIPTION_EXPIRY_WARNING_DAYS + 1)), 'active');
});

test('isSubscriptionExpired / isSubscriptionExpiringSoon helpers', () => {
  assert.equal(isSubscriptionExpired(dateDaysFromNow(-1)), true);
  assert.equal(isSubscriptionExpired(dateDaysFromNow(5)), false);
  assert.equal(isSubscriptionExpiringSoon(dateDaysFromNow(5)), true);
  assert.equal(isSubscriptionExpiringSoon(dateDaysFromNow(30)), false);
  assert.equal(isSubscriptionExpiringSoon(null), false);
});

test('formatExpiryDate formats a date string', () => {
  const formatted = formatExpiryDate('2026-12-31T00:00:00.000Z');
  assert.equal(typeof formatted, 'string');
  assert.ok(formatted.length > 0);
  assert.equal(formatExpiryDate(null), '');
});

test('isOrderTakingEnabled auto mode follows expiry (null takingOrders)', () => {
  assert.equal(isOrderTakingEnabled(null, null), true);
  assert.equal(isOrderTakingEnabled(dateDaysFromNow(10), null), true);
  assert.equal(isOrderTakingEnabled(dateDaysFromNow(-1), null), false);
});

test('isOrderTakingEnabled admin allow (true) overrides expiry', () => {
  assert.equal(isOrderTakingEnabled(dateDaysFromNow(-1), true), true);
  assert.equal(isOrderTakingEnabled(null, true), true);
});

test('isOrderTakingEnabled admin block (false) overrides everything', () => {
  assert.equal(isOrderTakingEnabled(dateDaysFromNow(10), false), false);
  assert.equal(isOrderTakingEnabled(null, false), false);
  assert.equal(isOrderTakingEnabled(dateDaysFromNow(-1), false), false);
});

test('getOrderTakingDisabledReason explains the block', () => {
  assert.equal(getOrderTakingDisabledReason(dateDaysFromNow(-1), null), 'Subscription has expired');
  assert.equal(getOrderTakingDisabledReason(null, false), 'Order taking is disabled for this customer');
  assert.equal(getOrderTakingDisabledReason(dateDaysFromNow(10), null), null);
  assert.equal(getOrderTakingDisabledReason(dateDaysFromNow(-1), true), null);
});

const customerWith = (overrides: { id?: string; name?: string; meals?: number; salads?: number; endDate?: Date | null }) => ({
  id: overrides.id || 'c1',
  name: overrides.name || 'Ali',
  subscription: {
    remaining_meals: overrides.meals ?? 10,
    remaining_salads: overrides.salads ?? 10,
    end_date: overrides.endDate === undefined ? null : overrides.endDate,
  },
});

test('buildSubscriptionNotifications ignores customers without a subscription', () => {
  assert.deepEqual(buildSubscriptionNotifications([{ id: 'x', name: 'No sub' }]), []);
});

test('buildSubscriptionNotifications alerts when only 2 meals left', () => {
  const items = buildSubscriptionNotifications([customerWith({ meals: 2, salads: 5 })]);
  const low = items.filter((i) => i.id.includes('-balance'));
  assert.equal(low.length, 1);
  assert.equal(low[0].detail, '2 meals left');
});

test('buildSubscriptionNotifications alerts when only 2 salads left', () => {
  const items = buildSubscriptionNotifications([customerWith({ meals: 5, salads: 2 })]);
  const low = items.filter((i) => i.id.includes('-balance'));
  assert.equal(low.length, 1);
  assert.equal(low[0].detail, '2 salads left');
});

test('buildSubscriptionNotifications alerts when both meals and salads are low', () => {
  const items = buildSubscriptionNotifications([customerWith({ meals: 1, salads: 2 })]);
  const low = items.filter((i) => i.id.includes('-balance'));
  assert.equal(low.length, 1);
  assert.equal(low[0].detail, '1 meal and 2 salads left');
});

test('buildSubscriptionNotifications does not alert when balance is above the threshold', () => {
  const items = buildSubscriptionNotifications([customerWith({ meals: 3, salads: 4 })]);
  assert.ok(!items.some((i) => i.id.includes('-balance')));
});

test('buildSubscriptionNotifications alerts for expired and expiring subscriptions', () => {
  const items = buildSubscriptionNotifications([
    customerWith({ id: 'expired', name: 'Sara', endDate: dateDaysFromNow(-1) }),
    customerWith({ id: 'soon', name: 'Hassan', endDate: dateDaysFromNow(SUBSCRIPTION_EXPIRY_WARNING_DAYS) }),
  ]);
  assert.ok(items.some((i) => i.id === 'expired-expired'));
  assert.ok(items.some((i) => i.id === 'soon-expiring'));
});

test('buildSubscriptionNotifications supports Arabic', () => {
  const items = buildSubscriptionNotifications(
    [customerWith({ id: 'c1', name: 'علي', meals: 2, salads: 1, endDate: dateDaysFromNow(-1) })],
    'ar'
  );
  assert.ok(items.some((i) => i.id === 'c1-expired'));
  const low = items.find((i) => i.id === 'c1-balance');
  assert.ok(low);
  assert.ok(low.detail!.includes('وجبتان'));
  assert.ok(low.detail!.includes('سلطة'));
  assert.ok(low.detail!.includes('متبقي'));
});
