'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';

interface User {
  id: number;
  username: string;
  role: string;
  country: string;
  country_code: string;
}

interface Order {
  id: number;
  restaurant_name: string;
  country_name: string;
  status: string;
  total_amount: number;
  created_at: string;
  user_name: string;
}

interface OrderDetail {
  id: number;
  restaurant_name: string;
  country_name: string;
  status: string;
  total_amount: number;
  created_at: string;
  user_name: string;
  items: OrderItem[];
}

interface OrderItem {
  id: number;
  item_name: string;
  description: string;
  quantity: number;
  price: number;
}

interface PaymentMethod {
  id: number;
  card_type: string;
  last_four: string;
  expiry_month: number;
  expiry_year: number;
  is_default: boolean;
}

export default function OrderList({ 
  user, 
  canCheckout, 
  canCancelOrder 
}: { 
  user: User;
  canCheckout: boolean;
  canCancelOrder: boolean;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOrders();
    if (canCheckout) {
      fetchPaymentMethods();
    }
  }, [canCheckout]);

  const fetchOrders = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/orders');
      setOrders(response.data.orders);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch orders');
    }
  };

  const fetchPaymentMethods = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/payments');
      setPaymentMethods(response.data.paymentMethods);
    } catch (err: any) {
      console.error('Failed to fetch payment methods:', err);
    }
  };

  const fetchOrderDetails = async (orderId: number) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/orders/${orderId}`);
      setSelectedOrder(response.data.order);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch order details');
    }
  };

  const handleOrderClick = (order: Order) => {
    if (selectedOrder?.id === order.id) {
      setSelectedOrder(null);
    } else {
      fetchOrderDetails(order.id);
    }
  };

  const handleCheckout = async (orderId: number) => {
    if (paymentMethods.length === 0) {
      alert('No payment methods available. Please contact admin to add payment methods.');
      return;
    }

    const defaultPaymentMethod = paymentMethods.find(pm => pm.is_default) || paymentMethods[0];
    
    setLoading(true);
    try {
      await axios.patch(`http://localhost:5000/api/orders/${orderId}/checkout`, {
        payment_method_id: defaultPaymentMethod.id
      });
      
      alert('Order checked out successfully!');
      fetchOrders();
      setSelectedOrder(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to checkout order');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    setLoading(true);
    try {
      await axios.patch(`http://localhost:5000/api/orders/${orderId}/cancel`);
      
      alert('Order cancelled successfully!');
      fetchOrders();
      setSelectedOrder(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to cancel order');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Orders</h2>
        <div className="text-sm text-gray-600">
          Showing orders for: <span className="font-medium">{user.country}</span>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Order History</h3>
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className={`card cursor-pointer transition-all ${
                  selectedOrder?.id === order.id
                    ? 'ring-2 ring-primary-500 border-primary-300'
                    : 'hover:shadow-lg'
                }`}
                onClick={() => handleOrderClick(order)}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <h4 className="font-medium text-gray-900">Order #{order.id}</h4>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm">{order.restaurant_name}</p>
                    <p className="text-gray-500 text-xs mt-1">
                      {order.user_name} • {formatDate(order.created_at)}
                    </p>
                    <p className="text-gray-500 text-xs">{order.country_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-900">${order.total_amount}</p>
                  </div>
                </div>

                {selectedOrder?.id === order.id && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="space-y-3">
                      {selectedOrder.items.map((item) => (
                        <div key={item.id} className="flex justify-between items-center text-sm">
                          <div>
                            <span className="font-medium">{item.item_name}</span>
                            <span className="text-gray-500 ml-2">x{item.quantity}</span>
                          </div>
                          <span className="text-gray-900">${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex space-x-2">
                      {order.status === 'pending' && canCheckout && (
                        <button
                          onClick={() => handleCheckout(order.id)}
                          disabled={loading}
                          className="btn-primary text-sm disabled:opacity-50"
                        >
                          {loading ? 'Processing...' : 'Checkout'}
                        </button>
                      )}
                      {order.status === 'pending' && canCancelOrder && (
                        <button
                          onClick={() => handleCancelOrder(order.id)}
                          disabled={loading}
                          className="btn-secondary text-sm disabled:opacity-50"
                        >
                          {loading ? 'Processing...' : 'Cancel'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {orders.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No orders found
              </div>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h3>
          <div className="card">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total Orders:</span>
                <span className="font-semibold">{orders.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Pending:</span>
                <span className="font-semibold text-yellow-600">
                  {orders.filter(o => o.status === 'pending').length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Completed:</span>
                <span className="font-semibold text-green-600">
                  {orders.filter(o => o.status === 'paid').length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Cancelled:</span>
                <span className="font-semibold text-red-600">
                  {orders.filter(o => o.status === 'cancelled').length}
                </span>
              </div>
            </div>

            {!canCheckout && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> Members cannot checkout orders. Please contact a manager or admin.
                </p>
              </div>
            )}

            {!canCancelOrder && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> Members cannot cancel orders. Please contact a manager or admin.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 