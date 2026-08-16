// This file is for type-checking the interfaces in src/types/index.ts.
// Since interfaces are a compile-time construct in TypeScript, we can't write
// traditional runtime unit tests for them. However, by creating mock objects
// that implement these interfaces, we can leverage the TypeScript compiler
// to ensure the types are correctly defined and can be instantiated without error.

import {
  User,
  Customer,
  Package,
  Subscription,
  Order,
  AuthUser,
  CustomerWithSubscription,
  OrderWithDetails,
  LoginForm,
  CustomerForm,
  OrderForm,
  ApiResponse,
  PaginatedResponse,
} from '../types';

// Mock User
const user: User = {
  id: 'user-123',
  name: 'John Doe',
  username: 'johndoe',
  password: 'hashedpassword',
  role: 'user',
  created_at: new Date(),
};

// Mock Customer
const customer: Customer = {
  id: 'cust-123',
  name: 'Jane Smith',
  phone: '1234567890',
  created_at: new Date(),
};

// Mock Package
const pkg: Package = {
  id: 'pkg-123',
  name: 'Basic Plan',
  meals_count: 20,
  salads_count: 10,
  created_at: new Date(),
};

// Mock Subscription
const subscription: Subscription = {
  id: 'sub-123',
  customer_id: 'cust-123',
  package_id: 'pkg-123',
  remaining_meals: 15,
  remaining_salads: 5,
  active: true,
  created_at: new Date(),
};

// Mock Order
const order: Order = {
  id: 'order-123',
  customer_id: 'cust-123',
  user_id: 'user-123',
  item_type: 'meal',
  created_at: new Date(),
};

// Mock AuthUser
const authUser: AuthUser = {
  id: 'user-456',
  name: 'Admin User',
  username: 'admin',
  role: 'admin',
};

// Mock CustomerWithSubscription
const customerWithSubscription: CustomerWithSubscription = {
  ...customer,
  subscription: {
    id: 'sub-456',
    remaining_meals: 10,
    remaining_salads: 5,
    package: pkg,
  },
};

// Mock OrderWithDetails
const orderWithDetails: OrderWithDetails = {
  ...order,
  customer: customer,
  user: authUser,
};

// Mock LoginForm
const loginForm: LoginForm = {
  username: 'testuser',
  password: 'password123',
};

// Mock CustomerForm
const customerForm: CustomerForm = {
  name: 'New Customer',
  phone: '0987654321',
  packageId: 'pkg-456',
};

// Mock OrderForm
const orderForm: OrderForm = {
  customerPhone: '1234567890',
  itemType: 'salad',
};

// Mock ApiResponse
const apiResponse: ApiResponse<Package> = {
  success: true,
  data: pkg,
  message: 'Package found',
};

const errorApiResponse: ApiResponse = {
    success: false,
    error: 'Not found',
  };

// Mock PaginatedResponse
const paginatedResponse: PaginatedResponse<Customer> = {
  success: true,
  data: [customer],
  pagination: {
    page: 1,
    limit: 10,
    total: 1,
    pages: 1,
  },
};

// This part is just to prevent "unused variable" errors from the compiler.
// By exporting them, we are making them available for other modules to use,
// which signals to the compiler that they are not unused.
export {
  user,
  customer,
  pkg,
  subscription,
  order,
  authUser,
  customerWithSubscription,
  orderWithDetails,
  loginForm,
  customerForm,
  orderForm,
  apiResponse,
  errorApiResponse,
  paginatedResponse
};
