-- Migration for existing Neon PostgreSQL databases.
-- Removes the subscription expiry date column without deleting customers, packages, or balances.
-- Run once in the Neon SQL Editor (or via psql).

ALTER TABLE subscriptions DROP COLUMN IF EXISTS end_date;

-- Optional: If any subscriptions were previously auto-blocked when they expired,
-- uncomment the line below to re-enable order taking for them:
-- UPDATE subscriptions SET taking_orders = NULL WHERE taking_orders = false;
