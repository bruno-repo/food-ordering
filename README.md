# Slooze Food Ordering Application

A full-stack food ordering web application with **Role-Based Access Control (RBAC)** and **Country-Based Access Control**, built with Node.js (Express) backend and Next.js frontend.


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


### Admin Users (Nick Fury)
- Can see ALL restaurants from both countries
- Full access to all data and features
- Can manage payment methods for all users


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

