# The Fitbar Subscribers

A full-stack web application for managing subscription orders and customers with role-based access control.

## 🚀 Features

- **Authentication & Authorization**: JWT-based authentication with role-based access (admin/staff)
- **Customer Management**: Add, edit, delete, and search customers
- **Package Management**: Create and manage subscription packages with meal/salad counts
- **Order Tracking**: Record and track meal/salad orders with usage logging
- **Reports & Analytics**: Generate reports with filtering and CSV export
- **Mobile-Responsive**: Optimized for both desktop and mobile devices
- **Real-time Updates**: Live updates and notifications

## 🛠 Tech Stack

- **Frontend**: Next.js 14 + React + TypeScript
- **Styling**: Tailwind CSS
- **Backend**: Next.js API routes (Node.js + TypeScript)
- **Database**: PostgreSQL (Neon)
- **Authentication**: JWT
- **Deployment**: Vercel

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- PostgreSQL database (Neon recommended)

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd thefitbarsubs
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Update the `.env` file with your actual values:
   ```env
   DATABASE_URL=postgresql://username:password@your-neon-hostname/neondb?sslmode=require
   JWT_SECRET=your-super-secret-jwt-key-here
   NODE_ENV=development
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

4. **Set up the database**
   
   Create the following tables in your PostgreSQL database:

   ```sql
   -- Users table
   CREATE TABLE users (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     name VARCHAR(255) NOT NULL,
     username VARCHAR(100) UNIQUE NOT NULL,
     password VARCHAR(255) NOT NULL,
     role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'staff')),
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   -- Packages table
   CREATE TABLE packages (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     name VARCHAR(255) NOT NULL,
     meals_count INTEGER NOT NULL,
     salads_count INTEGER NOT NULL,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   -- Customers table
   CREATE TABLE customers (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     name VARCHAR(255) NOT NULL,
     phone VARCHAR(10) UNIQUE NOT NULL,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   -- Subscriptions table
   CREATE TABLE subscriptions (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
     package_id UUID REFERENCES packages(id) ON DELETE CASCADE,
     remaining_meals INTEGER DEFAULT 0,
     remaining_salads INTEGER DEFAULT 0,
     active BOOLEAN DEFAULT true,
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );

   -- Orders table
   CREATE TABLE orders (
     id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
     customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
     user_id UUID REFERENCES users(id) ON DELETE CASCADE,
     item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('meal', 'salad')),
     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
   );
   ```

5. **Seed initial data (optional)**
   
   ```sql
   -- Create admin user
   INSERT INTO users (name, username, password, role) VALUES 
   ('Admin User', 'admin', '$2b$10$your-hashed-password', 'admin');
   
   -- Create staff user
   INSERT INTO users (name, username, password, role) VALUES 
   ('Staff User', 'staff', '$2b$10$your-hashed-password', 'staff');
   
   -- Create sample packages
   INSERT INTO packages (name, meals_count, salads_count) VALUES 
   ('Basic Plan', 10, 5),
   ('Premium Plan', 20, 10),
   ('Family Plan', 30, 15);
   ```

## 🚦 Running the Application

1. **Development mode**
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`

2. **Production build**
   ```bash
   npm run build
   npm start
   ```

## 👥 User Roles & Access

### Admin
- Full access to all features
- Manage customers (add, edit, delete, search)
- Manage subscription packages
- View reports and analytics
- Export data as CSV
- Access all admin pages

### Staff
- Search and add customers
- Record meal/salad orders
- Limited access to customer management
- Access only staff page

## 📱 Pages & Features

### Login Page (`/`)
- Username and password authentication
- Role-based redirect after login

### Admin Dashboard (`/admin`)
- Customer management overview
- Quick access to all admin features
- Customer search functionality

### Customer Management (`/admin/customers`)
- Add new customers with phone validation
- Edit existing customer information
- Delete customers with confirmation
- Search by name or phone number

### Package Management (`/admin/packages`)
- Create new subscription packages
- Set meal and salad counts per package
- Edit and delete packages

### Reports (`/admin/reports`)
- View all order history
- Filter by date range, customer, or staff
- Export data as CSV
- Real-time analytics

### Staff Page (`/staff`)
- Search customers by phone
- Record meal/salad orders
- Add new customers if not found
- Mobile-optimized interface

## 🎨 Design System

- **Primary Color**: `#3B235F` (Used for all main action buttons)
- **Typography**: Inter font family
- **Layout**: Mobile-first responsive design
- **Components**: Custom UI components with Tailwind CSS
- **Icons**: Lucide React icons

## 📞 Phone Validation

- **Format**: Exactly 10 digits
- **Mobile Support**: `inputMode="numeric"` for numeric keyboard
- **Validation**: Frontend and backend validation

## 🔐 Security Features

- JWT-based authentication
- Role-based access control
- Password hashing with bcrypt
- SQL injection protection with parameterized queries
- Environment variable configuration

## 📊 Database Schema

- **Users**: Admin and staff accounts
- **Customers**: Customer information with phone as unique identifier
- **Packages**: Subscription plans with meal/salad counts
- **Subscriptions**: Customer-package associations with remaining counts
- **Orders**: Order history and usage tracking

## 🚀 Deployment

### Vercel Deployment

1. **Connect to GitHub**
   - Push code to GitHub repository
   - Connect repository to Vercel

2. **Environment Variables**
   Set the following in Vercel dashboard:
   ```
   DATABASE_URL=your-production-database-url
   JWT_SECRET=your-production-jwt-secret
   NODE_ENV=production
   NEXT_PUBLIC_APP_URL=your-vercel-domain
   ```

3. **Deploy**
   - Vercel will automatically deploy on push to main branch
   - Custom domains can be configured in Vercel settings

## 🧪 Testing

```bash
# Run linting
npm run lint

# Type checking
npm run type-check
```

## 📝 API Endpoints

### Authentication
- `POST /api/auth/login` - User login

### Customers
- `GET /api/customers` - Get all customers
- `POST /api/customers` - Create customer
- `GET /api/customers/[phone]` - Get customer by phone
- `PUT /api/customers/[phone]` - Update customer
- `DELETE /api/customers/[phone]` - Delete customer

### Packages
- `GET /api/packages` - Get all packages
- `POST /api/packages` - Create package
- `PUT /api/packages/[id]` - Update package
- `DELETE /api/packages/[id]` - Delete package

### Orders
- `GET /api/orders` - Get all orders (with filters)
- `POST /api/orders` - Create order

### Users
- `GET /api/users` - Get all users (admin only)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation above
- Review the code comments for implementation details

---

**The Fitbar Subscribers** - Managing subscriptions made simple! 🎯

