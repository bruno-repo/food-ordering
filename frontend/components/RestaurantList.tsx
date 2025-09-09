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

interface Restaurant {
  id: number;
  name: string;
  description: string;
  country_name: string;
  menu_item_count: number;
  address: string;
  phone: string;
}

interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
}

interface CartItem {
  menu_item_id: number;
  name: string;
  price: number;
  quantity: number;
}

export default function RestaurantList({ user }: { user: User }) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const fetchRestaurants = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/restaurants');
      setRestaurants(response.data.restaurants);
    } catch (error) {
      console.error('Error fetching restaurants:', error);
    }
  };

  const fetchMenu = async (restaurantId: number) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/restaurants/${restaurantId}/menu`);
      setMenuItems(response.data.menuItems);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to fetch menu');
    }
  };

  const handleRestaurantClick = (restaurant: Restaurant) => {
    setSelectedRestaurant(restaurant);
    fetchMenu(restaurant.id);
    setCart([]);
  };

  const addToCart = (item: MenuItem) => {
    setCart(prev => {
      const existing = prev.find(cartItem => cartItem.menu_item_id === item.id);
      if (existing) {
        return prev.map(cartItem =>
          cartItem.menu_item_id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }
      return [...prev, { 
        menu_item_id: item.id,
        name: item.name, 
        price: item.price, 
        quantity: 1 
      }];
    });
  };

  const removeFromCart = (menuItemId: number) => {
    setCart(prev => prev.filter(item => item.menu_item_id !== menuItemId));
  };

  const updateQuantity = (menuItemId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(menuItemId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.menu_item_id === menuItemId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const createOrder = async () => {
    if (!selectedRestaurant || cart.length === 0) return;

    setLoading(true);
    try {
      const orderData = {
        restaurant_id: selectedRestaurant.id,
        items: cart.map(item => ({
          menu_item_id: item.menu_item_id,
          quantity: item.quantity
        }))
      };

      await axios.post('http://localhost:5000/api/orders', orderData);
      setCart([]);
      setSelectedRestaurant(null);
      setMenuItems([]);
      alert('Order created successfully!');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Restaurants</h2>
        <div className="text-sm text-gray-600">
          Showing restaurants for: <span className="font-medium">{user.country}</span>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Available Restaurants</h3>
          <div className="space-y-4">
            {restaurants.map((restaurant) => (
              <div
                key={restaurant.id}
                className={`card cursor-pointer transition-all ${
                  selectedRestaurant?.id === restaurant.id
                    ? 'ring-2 ring-primary-500 border-primary-300'
                    : 'hover:shadow-lg'
                }`}
                onClick={() => handleRestaurantClick(restaurant)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-lg font-semibold text-gray-900">{restaurant.name}</h4>
                    <p className="text-gray-600 text-sm mt-1">{restaurant.description}</p>
                    <p className="text-gray-500 text-xs mt-2">{restaurant.address}</p>
                    <p className="text-gray-500 text-xs">{restaurant.phone}</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {restaurant.country_name}
                    </span>
                    <p className="text-sm text-gray-600 mt-1">{restaurant.menu_item_count} items</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {selectedRestaurant && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Menu - {selectedRestaurant.name}
            </h3>
            
            <div className="space-y-4 mb-6">
              {menuItems.map((item) => (
                <div key={item.id} className="card">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{item.name}</h4>
                      <p className="text-gray-600 text-sm mt-1">{item.description}</p>
                      <p className="text-gray-500 text-xs mt-1">{item.category}</p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="text-lg font-semibold text-gray-900">${item.price}</p>
                      <button
                        onClick={() => addToCart(item)}
                        className="btn-primary text-sm mt-2"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {cart.length > 0 && (
              <div className="card">
                <h4 className="font-semibold text-gray-900 mb-4">Cart</h4>
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.menu_item_id} className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-gray-900">{item.name}</p>
                        <p className="text-sm text-gray-600">${item.price} each</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => updateQuantity(item.menu_item_id, item.quantity - 1)}
                          className="w-8 h-8 rounded-full bg-gray-200 text-gray-700 hover:bg-gray-300"
                        >
                          -
                        </button>
                        <span className="w-8 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.menu_item_id, item.quantity + 1)}
                          className="w-8 h-8 rounded-full bg-gray-200 text-gray-700 hover:bg-gray-300"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-4 mt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="font-semibold text-gray-900">Total:</span>
                    <span className="text-xl font-bold text-gray-900">${getTotalAmount().toFixed(2)}</span>
                  </div>
                  <button
                    onClick={createOrder}
                    disabled={loading}
                    className="btn-primary w-full disabled:opacity-50"
                  >
                    {loading ? 'Creating Order...' : 'Create Order'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
} 