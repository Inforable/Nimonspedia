import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiNode } from '../api/axios';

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
            console.log('[UserContext] Fetching user data via Node.js session check...');
            
            const response = await apiNode.get('/auth/validate-session');
            
            if (response.data.success && response.data.user) {
                console.log('[UserContext] User session valid:', response.data.user.id);
                
                setUser(response.data.user); 
                setError(null);
            } else {
                console.warn('[UserContext] No active user session found');
                setUser(null);
            }
        } catch (err) {
            console.error('[UserContext] Failed to fetch user data (401/Network Error):', err.message);
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    const refreshUser = useCallback(() => {
        setLoading(true);
        return fetchUser();
    }, [fetchUser]);

    const clearUser = useCallback(() => {
        console.log('[UserContext] Clearing user data locally');
        setUser(null);
        setError(null);
    }, []);

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    // Listen for storage events (cross-tab sync)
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

    // Listen for custom userDataChanged event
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
        userId: user?.id || null, 
        userRole: user?.role || null
    };

    return (
        <UserContext.Provider value={value}>
            {children}
        </UserContext.Provider>
    );
};

export default UserContext;