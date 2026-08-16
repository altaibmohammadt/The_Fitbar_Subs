-- Neon DB Schema for The Fitbar Subscribers
-- This schema is optimized for PostgreSQL on Neon

-- Enable UUID extension if we want to use auto-generated UUIDs (optional but good practice)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users (Staff/Admins)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL, -- In a real app, this should be a hash!
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Customers
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Subscription Packages
CREATE TABLE IF NOT EXISTS packages (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  name TEXT NOT NULL,
  meals_count INTEGER NOT NULL DEFAULT 0,
  salads_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
  package_id TEXT REFERENCES packages(id) ON DELETE SET NULL,
  remaining_meals INTEGER NOT NULL DEFAULT 0,
  remaining_salads INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN DEFAULT TRUE,
  end_date TIMESTAMP WITH TIME ZONE, -- Optional subscription expiry date (NULL = no expiry)
  taking_orders BOOLEAN DEFAULT NULL, -- NULL = auto (follow expiry), TRUE = admin allows, FALSE = admin blocks
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Non-destructive migration for existing databases (adds columns, keeps all data):
-- ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS end_date TIMESTAMP WITH TIME ZONE;
-- ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS taking_orders BOOLEAN DEFAULT NULL;

-- Orders (Logs of meals/salads taken)
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL, -- Staff who processed it
  item_type TEXT NOT NULL CHECK (item_type IN ('meal', 'salad')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer_id ON subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_package_id ON subscriptions(package_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

-- Sample data for testing (optional)
-- Uncomment and run these queries if you want sample data

/*
-- Create admin user (password: admin123)
INSERT INTO users (name, username, password, role) VALUES 
('Admin User', 'admin', '$2b$10$example_hashed_password_admin', 'admin');

-- Create staff user (password: staff123)
INSERT INTO users (name, username, password, role) VALUES 
('Staff User', 'staff', '$2b$10$example_hashed_password_staff', 'staff');

-- Create sample packages
INSERT INTO packages (name, meals_count, salads_count) VALUES 
('Basic Plan', 10, 5),
('Premium Plan', 20, 10),
('Family Plan', 30, 15);

-- Create sample customers
INSERT INTO customers (name, phone) VALUES 
('John Doe', '1234567890'),
('Jane Smith', '9876543210');

-- Create sample subscriptions
INSERT INTO subscriptions (customer_id, package_id, remaining_meals, remaining_salads) 
SELECT c.id, p.id, p.meals_count, p.salads_count
FROM customers c, packages p 
WHERE c.name = 'John Doe' AND p.name = 'Basic Plan';
*/
