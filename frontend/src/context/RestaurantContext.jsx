import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const RestaurantContext = createContext();

export const RestaurantProvider = ({ children }) => {
  const [restaurant, setRestaurant] = useState({
    name: 'The Grand Spice Restaurant & Lounge',
    logo: '🍽️',
    currency: '$',
    taxPercentage: 5,
    phone: '+1 (415) 890-2345',
    email: 'contact@grandspice.com'
  });
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/restaurant');
      if (res.data.success && res.data.data) {
        setRestaurant(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load restaurant config:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const formatPrice = (amount) => {
    const num = Number(amount) || 0;
    return `${restaurant.currency || '$'}${num.toFixed(2)}`;
  };

  return (
    <RestaurantContext.Provider value={{ restaurant, loading, refreshRestaurant: fetchSettings, formatPrice }}>
      {children}
    </RestaurantContext.Provider>
  );
};

export const useRestaurant = () => useContext(RestaurantContext);