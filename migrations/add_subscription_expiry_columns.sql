-- Non-destructive migration for existing Neon databases.
-- Adds expiry / order-taking columns to subscriptions WITHOUT touching existing data.
-- Run once against your database (psql / Neon SQL editor).

ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS end_date TIMESTAMP WITH TIME ZONE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS taking_orders BOOLEAN DEFAULT NULL;

-- Existing rows: end_date = NULL (treated as "no expiry"), taking_orders = NULL (auto).
-- Nothing is deleted or rewritten.
