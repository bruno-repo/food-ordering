# Slooze Food Ordering Application

A full-stack food ordering web application with **Role-Based Access Control (RBAC)** and **Country-Based Access Control**, built with Node.js (Express) backend and Next.js frontend.

## 🎯 Features Implemented

### ✅ Core Requirements (12 points)
- **Full-stack web application** with modern UI/UX
- **Restaurant and menu management** with country-based data
- **Order creation and management** system
- **Payment processing** with multiple payment methods
- **User authentication** using JWT tokens

### ✅ RBAC Implementation (8 points)
| Feature | Admin | Manager | Member |
|---------|-------|---------|---------|
| View restaurants & menu | ✅ | ✅ | ✅ |
| Create order | ✅ | ✅ | ✅ |
| Checkout & pay | ✅ | ✅ | ❌ |
| Cancel order | ✅ | ✅ | ❌ |
| Update payment method | ✅ | ❌ | ❌ |

### ✅ Country-Based Access Control (10 points - Bonus)
- **India users** (Captain Marvel, Thanos, Thor) can only access India restaurants and data
- **America users** (Captain America, Travis) can only access America restaurants and data
- **Admin users** (Nick Fury) have access to all countries
- **Data isolation** enforced at database query level

## 🏗️ Architecture

```
├── Backend (Node.js + Express)
│   ├── Authentication & Authorization
│   ├── Role-Based Access Control (RBAC)
│   ├── Country-Based Data Filtering
│   ├── SQLite Database with proper relationships
│   └── RESTful API endpoints
│
├── Frontend (Next.js + TypeScript)
│   ├── Responsive UI with Tailwind CSS
│   ├── Role-aware components
│   ├── Country-restricted data display
│   └── State management with React hooks
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd slooze-fullstack-challenge
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Start the application**
   ```bash
   npm run dev
   ```

This will start both backend (port 5000) and frontend (port 3000) concurrently.

### Manual Start (Alternative)
```bash
# Terminal 1 - Backend
cd backend
npm install
npm run dev

# Terminal 2 - Frontend  
cd frontend
npm install
npm run dev
```

## 🔐 Demo Accounts

| Username | Password | Role | Country | Access Level |
|----------|----------|------|---------|--------------|
| `nick_fury` | `password123` | Admin | India | Full access to all features and countries |
| `captain_marvel` | `password123` | Manager | India | Can checkout/cancel orders, India data only |
| `captain_america` | `password123` | Manager | America | Can checkout/cancel orders, America data only |
| `thanos` | `password123` | Member | India | View restaurants & create orders, India data only |
| `thor` | `password123` | Member | India | View restaurants & create orders, India data only |
| `travis` | `password123` | Member | America | View restaurants & create orders, America data only |

## 🌍 Country-Based Access Demo

### India Users (Captain Marvel, Thanos, Thor)
- Can only see: Delhi Dhaba, Taj Palace
- Can only access Indian cuisine menu items
- Orders are restricted to India restaurants

### America Users (Captain America, Travis)  
- Can only see: NYC Pizza, LA Tacos
- Can only access American/Mexican menu items
- Orders are restricted to America restaurants

### Admin Users (Nick Fury)
- Can see ALL restaurants from both countries
- Full access to all data and features
- Can manage payment methods for all users

## 📁 Project Structure

```
├── backend/
│   ├── database/
│   │   └── init.js          # Database schema & seed data
│   ├── middleware/
│   │   └── auth.js          # JWT auth & RBAC middleware
│   ├── routes/
│   │   ├── auth.js          # Authentication endpoints
│   │   ├── restaurants.js   # Restaurant management
│   │   ├── orders.js        # Order management
│   │   └── payments.js      # Payment method management
│   └── server.js            # Express server setup
│
├── frontend/
│   ├── app/
│   │   ├── dashboard/       # Main dashboard page
│   │   ├── globals.css      # Tailwind CSS styles
│   │   ├── layout.tsx       # Root layout
│   │   └── page.tsx         # Login page
│   ├── components/
│   │   ├── RestaurantList.tsx    # Restaurant browsing
│   │   ├── OrderList.tsx         # Order management
│   │   ├── PaymentMethods.tsx    # Payment admin
│   │   └── UserManagement.tsx    # User overview
│   └── package.json
│
└── package.json              # Root workspace config
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `GET /api/auth/users` - List all users (Admin only)

### Restaurants
- `GET /api/restaurants` - List restaurants (country-filtered)
- `GET /api/restaurants/:id` - Get restaurant details
- `GET /api/restaurants/:id/menu` - Get restaurant menu
- `POST /api/restaurants` - Create restaurant (Admin only)
- `POST /api/restaurants/:id/menu` - Add menu item (Admin only)

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders` - List orders (country-filtered)
- `GET /api/orders/:id` - Get order details
- `PATCH /api/orders/:id/checkout` - Checkout order
- `PATCH /api/orders/:id/cancel` - Cancel order

### Payments
- `GET /api/payments` - List payment methods
- `POST /api/payments` - Add payment method (Admin only)
- `PUT /api/payments/:id` - Update payment method (Admin only)
- `DELETE /api/payments/:id` - Delete payment method (Admin only)

## 🗄️ Database Schema

The application uses SQLite with the following key tables:

- **users** - User accounts with roles and country assignments
- **roles** - Role definitions and permissions
- **countries** - Country information
- **restaurants** - Restaurant data with country association
- **menu_items** - Food items linked to restaurants
- **orders** - Order records with status tracking
- **order_items** - Individual items in orders
- **payment_methods** - User payment information

## 🛡️ Security Features

- **JWT-based authentication** with 24-hour expiry
- **Role-based access control** at API endpoint level
- **Country-based data filtering** enforced in database queries
- **Input validation** and sanitization
- **Rate limiting** to prevent abuse
- **Helmet.js** for security headers

## 🎨 UI/UX Features

- **Responsive design** that works on all devices
- **Role-aware interface** that shows/hides features based on permissions
- **Country indicators** throughout the interface
- **Real-time feedback** for all user actions
- **Modern card-based layout** with smooth transitions
- **Accessibility features** with proper ARIA labels

## 🧪 Testing the Application

1. **Login as different users** to see role-based access
2. **Switch between countries** to see data isolation
3. **Create orders** and test checkout/cancellation permissions
4. **Manage payment methods** as admin
5. **View user management** dashboard as admin

## 🚀 Deployment

### Backend Deployment
```bash
cd backend
npm run build
npm start
```

### Frontend Deployment
```bash
cd frontend
npm run build
npm start
```

### Environment Variables

# Backend
JWT_SECRET=your-secret-key
PORT=5000

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:5000
```

## 📊 Performance & Scalability

- **SQLite** for development (can be easily migrated to PostgreSQL/MySQL)
- **Connection pooling** ready for production databases
- **Efficient queries** with proper indexing
- **Frontend optimization** with Next.js features
- **API rate limiting** to prevent abuse

## 📝 Technical Decisions

### Why Node.js + Express?
- **Fast development** and large ecosystem
- **Easy to understand** for team members
- **Great for REST APIs** with middleware support
- **Excellent performance** for this use case

### Why Next.js?
- **Server-side rendering** for better SEO
- **TypeScript support** for type safety
- **Built-in routing** and API routes
- **Excellent developer experience**


