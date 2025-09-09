'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import RestaurantList from '../../components/RestaurantList';
import OrderList from '../../components/OrderList';
import PaymentMethods from '../../components/PaymentMethods';
import UserManagement from '../../components/UserManagement';

interface User {
  id: number;
  username: string;
  role: string;
  country: string;
  country_code: string;
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('restaurants');
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      router.push('/');
      return;
    }

    setUser(JSON.parse(userData));
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  if (!user) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const canCheckout = ['admin', 'manager'].includes(user.role);
  const canCancelOrder = ['admin', 'manager'].includes(user.role);
  const canManagePayments = user.role === 'admin';

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">Slooze Food Ordering</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-700">
                <span className="font-medium">{user.username}</span>
                <span className="mx-2">•</span>
                <span className="capitalize">{user.role}</span>
                <span className="mx-2">•</span>
                <span>{user.country}</span>
              </div>
              <button
                onClick={handleLogout}
                className="btn-secondary text-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('restaurants')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'restaurants'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Restaurants
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'orders'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Orders
            </button>
            {canManagePayments && (
              <button
                onClick={() => setActiveTab('payments')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'payments'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Payment Methods
              </button>
            )}
            {user.role === 'admin' && (
              <button
                onClick={() => setActiveTab('users')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'users'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                User Management
              </button>
            )}
          </nav>
        </div>

        <div className="space-y-6">
          {activeTab === 'restaurants' && (
            <RestaurantList user={user} />
          )}
          {activeTab === 'orders' && (
            <OrderList 
              user={user} 
              canCheckout={canCheckout}
              canCancelOrder={canCancelOrder}
            />
          )}
          {activeTab === 'payments' && canManagePayments && (
            <PaymentMethods />
          )}
          {activeTab === 'users' && user.role === 'admin' && (
            <UserManagement />
          )}
        </div>
      </div>
    </div>
  );
} 