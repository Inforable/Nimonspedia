import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiPhp } from '../api/axios';

const UserContext = createContext(null);

export const useUserContext = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUserContext must be used within a UserProvider');
  }
  return context;
};

export const UserProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchUser = useCallback(async () => {
    try {
      console.log('[UserContext] Fetching user data...');
      const response = await apiPhp.get('/user/me');
      if (response.data.success && response.data.data) {
        console.log('[UserContext] User data fetched:', response.data.data.user_id);
        setUser(response.data.data);
        setError(null);
      } else {
        console.warn('[UserContext] No user data returned');
        setUser(null);
      }
    } catch (err) {
      console.error('[UserContext] Failed to fetch user data:', err);
      setUser(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshUser = useCallback(() => {
    setLoading(true);
    return fetchUser();
  }, [fetchUser]);

  const clearUser = useCallback(() => {
    console.log('[UserContext] Clearing user data');
    setUser(null);
    setError(null);
  }, []);

  // Fetch user data on mount
  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // Listen for storage events (cross-tab)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'user_data' || e.key === null) {
        console.log('[UserContext] Storage change detected, refreshing user data');
        refreshUser();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [refreshUser]);

  // Listen for custom userDataChanged event (same-tab)
  useEffect(() => {
    const handleUserDataChanged = () => {
      console.log('[UserContext] userDataChanged event detected, refreshing user data');
      refreshUser();
    };

    window.addEventListener('userDataChanged', handleUserDataChanged);
    return () => window.removeEventListener('userDataChanged', handleUserDataChanged);
  }, [refreshUser]);

  const value = {
    user,
    loading,
    error,
    refreshUser,
    clearUser,
    userId: user?.user_id || null,
    userRole: user?.role || null
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export default UserContext;
