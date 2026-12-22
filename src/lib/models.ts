import pool, { query } from './database';
import { User, Customer, Package, Subscription, Order, AuthUser, CustomerWithSubscription } from '@/types';
import { hashPassword, comparePassword } from './auth';
import {
  getOrderTakingDisabledReason,
  isOrderTakingEnabled,
} from './subscriptions';

// User operations
export const createUser = async (userData: {
  name: string;
  username: string;
  password: string;
  role: 'admin' | 'staff' | 'user';
}): Promise<User> => {
  const hashedPassword = await hashPassword(userData.password);
  const result = await query(
    `INSERT INTO users (name, username, password, role) 
     VALUES ($1, $2, $3, $4) 
     RETURNING *`,
    [userData.name, userData.username, hashedPassword, userData.role]
  );
  return result.rows[0];
};

export const getUserByUsername = async (username: string): Promise<User | null> => {
  const result = await query('SELECT * FROM users WHERE username = $1', [username]);
  return result.rows[0] || null;
};

export const verifyUser = async (username: string, password: string): Promise<AuthUser | null> => {
  const user = await getUserByUsername(username);
  if (user && await comparePassword(password, user.password)) {
    const { password: _, ...authUser } = user;
    return authUser as AuthUser;
  }
  return null;
};

export const getAllUsers = async (): Promise<User[]> => {
  const result = await query('SELECT * FROM users ORDER BY created_at DESC', []);
  return result.rows;
};

export const getUserById = async (id: string): Promise<User | null> => {
  const result = await query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
};

export const updateUser = async (
  id: string,
  updates: {
    name?: string;
    username?: string;
    password?: string;
    role?: 'admin' | 'staff' | 'user';
  }
): Promise<User> => {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (updates.name !== undefined) {
    fields.push(`name = $${paramCount}`);
    values.push(updates.name);
    paramCount++;
  }
  if (updates.username !== undefined) {
    fields.push(`username = $${paramCount}`);
    values.push(updates.username);
    paramCount++;
  }
  if (updates.password !== undefined) {
    const hashedPassword = await hashPassword(updates.password);
    fields.push(`password = $${paramCount}`);
    values.push(hashedPassword);
    paramCount++;
  }
  if (updates.role !== undefined) {
    fields.push(`role = $${paramCount}`);
    values.push(updates.role);
    paramCount++;
  }

  if (fields.length === 0) {
    throw new Error('No fields to update');
  }

  values.push(id);
  const result = await query(
    `UPDATE users SET ${fields.join(', ')} 
     WHERE id = $${paramCount} 
     RETURNING *`,
    values
  );
  return result.rows[0];
};

export const countAdmins = async (): Promise<number> => {
  const result = await query("SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin'", []);
  return result.rows[0]?.count ?? 0;
};

export const deleteUser = async (id: string): Promise<boolean> => {
  const result = await query('DELETE FROM users WHERE id = $1', [id]);
  return (result.rowCount || 0) > 0;
};

// Customer operations
export const createCustomer = async (customerData: {
  name: string;
  phone: string;
}): Promise<Customer> => {
  const result = await query(
    `INSERT INTO customers (name, phone) 
     VALUES ($1, $2) 
     RETURNING *`,
    [customerData.name, customerData.phone]
  );
  return result.rows[0];
};

export const getCustomerByPhone = async (phone: string): Promise<Customer | null> => {
  const result = await query('SELECT * FROM customers WHERE phone = $1', [phone]);
  return result.rows[0] || null;
};

export const getCustomerWithSubscriptionByPhone = async (phone: string): Promise<CustomerWithSubscription | null> => {
  const result = await query(
    `SELECT 
      c.id,
      c.name,
      c.phone,
      c.created_at,
      s.id as subscription_id,
      s.remaining_meals,
      s.remaining_salads,
      s.taking_orders,
      p.id as package_id,
      p.name as package_name,
      p.meals_count as package_meals_count,
      p.salads_count as package_salads_count
    FROM customers c
    LEFT JOIN subscriptions s ON c.id = s.customer_id AND s.active = true
    LEFT JOIN packages p ON s.package_id = p.id
    WHERE c.phone = $1`,
    [phone]
  );
  
  const row = result.rows[0];
  if (!row) return null;
  
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    created_at: row.created_at,
    subscription: row.subscription_id ? {
      id: row.subscription_id,
      remaining_meals: row.remaining_meals,
      remaining_salads: row.remaining_salads,
      taking_orders: row.taking_orders === null ? null : row.taking_orders,
      package: {
        id: row.package_id || '',
        name: row.package_name || 'Unknown Package',
        meals_count: row.package_meals_count,
        salads_count: row.package_salads_count,
        created_at: new Date()
      }
    } : undefined
  };
};

export const getCustomerById = async (id: string): Promise<Customer | null> => {
  const result = await query('SELECT * FROM customers WHERE id = $1', [id]);
  return result.rows[0] || null;
};

export const getAllCustomers = async (search?: string): Promise<Customer[]> => {
  if (search) {
    const result = await query(
      `SELECT * FROM customers 
       WHERE name ILIKE $1 OR phone ILIKE $1 
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );
    return result.rows;
  }
  const result = await query('SELECT * FROM customers ORDER BY created_at DESC', []);
  return result.rows;
};

export const getAllCustomersWithSubscriptions = async (search?: string): Promise<CustomerWithSubscription[]> => {
  let queryText = `
    SELECT 
      c.id,
      c.name,
      c.phone,
      c.created_at,
      s.id as subscription_id,
      s.remaining_meals,
      s.remaining_salads,
      s.taking_orders,
      p.id as package_id,
      p.name as package_name,
      p.meals_count as package_meals_count,
      p.salads_count as package_salads_count
    FROM customers c
    LEFT JOIN subscriptions s ON c.id = s.customer_id AND s.active = true
    LEFT JOIN packages p ON s.package_id = p.id
  `;
  
  const values: any[] = [];
  
  if (search) {
    queryText += ` WHERE c.name ILIKE $1 OR c.phone ILIKE $1`;
    values.push(`%${search}%`);
  }
  
  queryText += ` ORDER BY c.created_at DESC`;
  
  const result = await query(queryText, values);
  
  return result.rows.map(row => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    created_at: row.created_at,
    subscription: row.subscription_id ? {
      id: row.subscription_id,
      remaining_meals: row.remaining_meals,
      remaining_salads: row.remaining_salads,
      taking_orders: row.taking_orders === null ? null : row.taking_orders,
      package: {
        id: row.package_id || '',
        name: row.package_name || 'Unknown Package',
        meals_count: row.package_meals_count,
        salads_count: row.package_salads_count,
        created_at: new Date()
      }
    } : undefined
  }));
};

export const updateCustomer = async (id: string, updates: {
  name?: string;
  phone?: string;
}): Promise<Customer> => {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (updates.name) {
    fields.push(`name = $${paramCount}`);
    values.push(updates.name);
    paramCount++;
  }
  if (updates.phone) {
    fields.push(`phone = $${paramCount}`);
    values.push(updates.phone);
    paramCount++;
  }

  if (fields.length === 0) {
    throw new Error('No fields to update');
  }

  values.push(id);
  const result = await query(
    `UPDATE customers SET ${fields.join(', ')} 
     WHERE id = $${paramCount} 
     RETURNING *`,
    values
  );
  return result.rows[0];
};

export const updateCustomerWithPackage = async (
  customerId: string,
  updates: {
    name?: string;
    phone?: string;
  },
  packageId?: string
): Promise<{ customer: Customer; subscription?: Subscription }> => {
  // Update customer basic info
  const customer = await updateCustomer(customerId, updates);
  
  let subscription: Subscription | undefined;
  
  // If package is being changed, update subscription
  if (packageId) {
    const existingSubscription = await getSubscriptionByCustomer(customerId);
    const newPackage = await getPackageById(packageId);
    
    if (!newPackage) {
      throw new Error('Package not found');
    }
    
    if (existingSubscription) {
      // Deactivate existing subscription
      await updateSubscription(existingSubscription.id, { active: false });
    }
    
    // Create new subscription with added remaining balance
    const newRemainingMeals = (existingSubscription?.remaining_meals || 0) + newPackage.meals_count;
    const newRemainingSalads = (existingSubscription?.remaining_salads || 0) + newPackage.salads_count;
    
    subscription = await query(
      `INSERT INTO subscriptions (customer_id, package_id, remaining_meals, remaining_salads, active) 
       VALUES ($1, $2, $3, $4, true) 
       RETURNING *`,
      [customerId, packageId, newRemainingMeals, newRemainingSalads]
    ).then(result => result.rows[0]);
  }
  
  return { customer, subscription };
};

export const deleteCustomer = async (id: string): Promise<boolean> => {
  const result = await query('DELETE FROM customers WHERE id = $1', [id]);
  return (result.rowCount || 0) > 0;
};

// Package operations
export const createPackage = async (packageData: {
  name: string;
  meals_count: number;
  salads_count: number;
}): Promise<Package> => {
  const result = await query(
    `INSERT INTO packages (name, meals_count, salads_count) 
     VALUES ($1, $2, $3) 
     RETURNING *`,
    [packageData.name, packageData.meals_count, packageData.salads_count]
  );
  return result.rows[0];
};

export const getAllPackages = async (): Promise<Package[]> => {
  const result = await query('SELECT * FROM packages ORDER BY created_at DESC', []);
  return result.rows;
};

export const getPackageById = async (id: string): Promise<Package | null> => {
  const result = await query('SELECT * FROM packages WHERE id = $1', [id]);
  return result.rows[0] || null;
};

export const updatePackage = async (id: string, updates: {
  name?: string;
  meals_count?: number;
  salads_count?: number;
}): Promise<Package> => {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (updates.name) {
    fields.push(`name = $${paramCount}`);
    values.push(updates.name);
    paramCount++;
  }
  if (updates.meals_count !== undefined) {
    fields.push(`meals_count = $${paramCount}`);
    values.push(updates.meals_count);
    paramCount++;
  }
  if (updates.salads_count !== undefined) {
    fields.push(`salads_count = $${paramCount}`);
    values.push(updates.salads_count);
    paramCount++;
  }

  if (fields.length === 0) {
    throw new Error('No fields to update');
  }

  values.push(id);
  const result = await query(
    `UPDATE packages SET ${fields.join(', ')} 
     WHERE id = $${paramCount} 
     RETURNING *`,
    values
  );
  return result.rows[0];
};

export const deletePackage = async (id: string): Promise<boolean> => {
  const result = await query('DELETE FROM packages WHERE id = $1', [id]);
  return (result.rowCount || 0) > 0;
};

// Subscription operations
export const createSubscription = async (subscriptionData: {
  customer_id: string;
  package_id: string;
}): Promise<Subscription> => {
  // Get package details to set initial remaining counts
  const packageResult = await query('SELECT * FROM packages WHERE id = $1', [subscriptionData.package_id]);
  const packageData = packageResult.rows[0];
  
  if (!packageData) {
    throw new Error('Package not found');
  }

  const result = await query(
    `INSERT INTO subscriptions (customer_id, package_id, remaining_meals, remaining_salads) 
     VALUES ($1, $2, $3, $4) 
     RETURNING *`,
    [subscriptionData.customer_id, subscriptionData.package_id, packageData.meals_count, packageData.salads_count]
  );
  return result.rows[0];
};

export const getSubscriptionByCustomer = async (customer_id: string): Promise<Subscription | null> => {
  const result = await query(
    `SELECT s.*, p.name as package_name, p.meals_count, p.salads_count 
     FROM subscriptions s 
     JOIN packages p ON s.package_id = p.id 
     WHERE s.customer_id = $1 AND s.active = true`,
    [customer_id]
  );
  return result.rows[0] || null;
};

export const updateSubscription = async (id: string, updates: {
  remaining_meals?: number;
  remaining_salads?: number;
  active?: boolean;
}): Promise<Subscription> => {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (updates.remaining_meals !== undefined) {
    fields.push(`remaining_meals = $${paramCount}`);
    values.push(updates.remaining_meals);
    paramCount++;
  }
  if (updates.remaining_salads !== undefined) {
    fields.push(`remaining_salads = $${paramCount}`);
    values.push(updates.remaining_salads);
    paramCount++;
  }
  if (updates.active !== undefined) {
    fields.push(`active = $${paramCount}`);
    values.push(updates.active);
    paramCount++;
  }

  if (fields.length === 0) {
    throw new Error('No fields to update');
  }

  values.push(id);
  const result = await query(
    `UPDATE subscriptions SET ${fields.join(', ')} 
     WHERE id = $${paramCount} 
     RETURNING *`,
    values
  );
  return result.rows[0];
};

// Toggle whether orders can be taken for a customer's current subscription
export const updateSubscriptionTakingOrders = async (
  customerId: string,
  takingOrders: boolean
): Promise<Subscription | null> => {
  const subscription = await getSubscriptionByCustomer(customerId);
  if (!subscription) return null;

  const result = await query(
    `UPDATE subscriptions SET taking_orders = $1 WHERE id = $2 RETURNING *`,
    [takingOrders, subscription.id]
  );
  return result.rows[0] || null;
};

// Renew a customer's current subscription:
// refills the balance from the package and re-enables order-taking.
export const renewSubscription = async (customerId: string): Promise<Subscription | null> => {
  const subscription = await getSubscriptionByCustomer(customerId);
  if (!subscription) return null;

  const result = await query(
    `UPDATE subscriptions
     SET remaining_meals = $1,
         remaining_salads = $2,
         taking_orders = NULL,
         active = true
     WHERE id = $3
     RETURNING *`,
    [subscription.meals_count, subscription.salads_count, subscription.id]
  );
  return result.rows[0] || null;
};

// Order operations
export const createOrder = async (orderData: {
  customer_id: string;
  user_id: string;
  item_type: 'meal' | 'salad';
}): Promise<Order> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the customer's active subscription row to prevent race conditions
    const subResult = await client.query(
      `SELECT id, remaining_meals, remaining_salads, taking_orders
       FROM subscriptions
       WHERE customer_id = $1 AND active = true
       FOR UPDATE`,
      [orderData.customer_id]
    );
    const subscription = subResult.rows[0];

    if (!subscription) {
      throw new Error('Customer does not have an active subscription');
    }

    // Block orders when order-taking is disabled
    if (!isOrderTakingEnabled(subscription.taking_orders)) {
      throw new Error(
        getOrderTakingDisabledReason(subscription.taking_orders) ||
        'Order taking is disabled for this customer'
      );
    }

    // Atomically decrement balance only if remaining count > 0
    if (orderData.item_type === 'meal') {
      const decResult = await client.query(
        `UPDATE subscriptions
         SET remaining_meals = remaining_meals - 1
         WHERE id = $1 AND remaining_meals > 0
         RETURNING id`,
        [subscription.id]
      );
      if ((decResult.rowCount || 0) === 0) {
        throw new Error('No meals remaining for this customer');
      }
    } else if (orderData.item_type === 'salad') {
      const decResult = await client.query(
        `UPDATE subscriptions
         SET remaining_salads = remaining_salads - 1
         WHERE id = $1 AND remaining_salads > 0
         RETURNING id`,
        [subscription.id]
      );
      if ((decResult.rowCount || 0) === 0) {
        throw new Error('No salads remaining for this customer');
      }
    }

    const orderResult = await client.query(
      `INSERT INTO orders (customer_id, user_id, item_type)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [orderData.customer_id, orderData.user_id, orderData.item_type]
    );

    await client.query('COMMIT');
    return orderResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const getAllOrders = async (filters?: {
  customer_phone?: string;
  user_id?: string;
  date_from?: string;
  date_to?: string;
}): Promise<Order[]> => {
  let queryText = `
    SELECT o.*, c.name as customer_name, c.phone as customer_phone, u.name as user_name
    FROM orders o
    JOIN customers c ON o.customer_id = c.id
    JOIN users u ON o.user_id = u.id
  `;
  
  const conditions: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (filters?.customer_phone) {
    conditions.push(`c.phone = $${paramCount}`);
    values.push(filters.customer_phone);
    paramCount++;
  }

  if (filters?.user_id) {
    conditions.push(`o.user_id = $${paramCount}`);
    values.push(filters.user_id);
    paramCount++;
  }

  if (filters?.date_from) {
    conditions.push(`DATE(o.created_at) >= $${paramCount}`);
    values.push(filters.date_from);
    paramCount++;
  }

  if (filters?.date_to) {
    conditions.push(`DATE(o.created_at) <= $${paramCount}`);
    values.push(filters.date_to);
    paramCount++;
  }

  if (conditions.length > 0) {
    queryText += ` WHERE ${conditions.join(' AND ')}`;
  }

  queryText += ' ORDER BY o.created_at DESC';

  const result = await query(queryText, values);
  return result.rows;
};

// Alias for getAllUsers to maintain consistency with API route
export const getUsers = getAllUsers;

