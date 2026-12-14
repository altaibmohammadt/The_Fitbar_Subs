import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isOrderTakingEnabled,
  getOrderTakingDisabledReason,
  buildSubscriptionNotifications,
} from '../lib/subscriptions';

test('isOrderTakingEnabled allows orders unless explicitly blocked', () => {
  assert.equal(isOrderTakingEnabled(null), true);
  assert.equal(isOrderTakingEnabled(undefined), true);
  assert.equal(isOrderTakingEnabled(true), true);
  assert.equal(isOrderTakingEnabled(false), false);
});

test('getOrderTakingDisabledReason explains when order taking is disabled', () => {
  assert.equal(getOrderTakingDisabledReason(false), 'Order taking is disabled for this customer');
  assert.equal(getOrderTakingDisabledReason(true), null);
  assert.equal(getOrderTakingDisabledReason(null), null);
});

const customerWith = (overrides: { id?: string; name?: string; meals?: number; salads?: number }) => ({
  id: overrides.id || 'c1',
  name: overrides.name || 'Ali',
  subscription: {
    remaining_meals: overrides.meals ?? 10,
    remaining_salads: overrides.salads ?? 10,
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

test('buildSubscriptionNotifications supports Arabic', () => {
  const items = buildSubscriptionNotifications(
    [customerWith({ id: 'c1', name: 'علي', meals: 2, salads: 1 })],
    'ar'
  );
  const low = items.find((i) => i.id === 'c1-balance');
  assert.ok(low);
  assert.ok(low.detail!.includes('وجبتان'));
  assert.ok(low.detail!.includes('سلطة'));
  assert.ok(low.detail!.includes('متبقي'));
});
