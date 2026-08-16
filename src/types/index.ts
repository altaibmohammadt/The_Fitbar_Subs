// Types for our application

export interface User {
  id: string;
  name: string;
  username: string;
  password: string;
  role: 'admin' | 'staff' | 'user';
  created_at: Date;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  created_at: Date;
}

export interface Package {
  id: string;
  name: string;
  meals_count: number;
  salads_count: number;
  created_at: Date;
}

export interface Subscription {
  id: string;
  customer_id: string;
  package_id: string;
  remaining_meals: number;
  remaining_salads: number;
  active: boolean;
  end_date?: Date | string | null;
  taking_orders?: boolean | null;
  created_at: Date;
  meals_count?: number;
  salads_count?: number;
}

export interface Order {
  id: string;
  customer_id: string;
  user_id: string;
  item_type: 'meal' | 'salad';
  created_at: Date;
}

// Extended types for API responses
export interface AuthUser {
  id: string;
  name: string;
  username: string;
  role: 'admin' | 'staff' | 'user';
}

export interface CustomerWithSubscription extends Customer {
  subscription?: {
    id: string;
    remaining_meals: number;
    remaining_salads: number;
    end_date?: Date | string | null;
    taking_orders?: boolean | null;
    package: Package;
  };
}

export interface OrderWithDetails extends Order {
  customer: Customer;
  user: AuthUser;
}

// Form types
export interface LoginForm {
  username: string;
  password: string;
}

export interface CustomerForm {
  name: string;
  phone: string;
  packageId?: string;
}

export interface OrderForm {
  customerPhone: string;
  itemType: 'meal' | 'salad';
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

