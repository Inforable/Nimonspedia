import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export const useSocketContext = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

  const connect = useCallback(() => {
    if (socket?.connected) {
      console.log('[SocketContext] Already connected, skipping...');
      return;
    }

    const token = localStorage.getItem('jwt_token') || localStorage.getItem('admin_token');

    if (!token) {
      console.warn('[SocketContext] ⚠️ No token available, cannot connect to WebSocket');
      return;
    }

    console.log('[SocketContext] 🔌 Connecting to WebSocket...', {
      url: SOCKET_URL,
      hasToken: !!token,
      tokenPreview: token ? `${token.substring(0, 20)}...` : 'none'
    });

    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      auth: {
        token: token || undefined
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    newSocket.on('connect', () => {
      console.log('[SocketContext] ✅ Connected to WebSocket server');
      setIsConnected(true);
      setReconnectAttempts(0);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('[SocketContext] ❌ Disconnected from WebSocket:', reason);
      setIsConnected(false);

      if (reason === 'io server disconnect') {
        setTimeout(() => {
          newSocket.connect();
        }, 1000);
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('[SocketContext] ❌ Connection error:', error.message);
      setIsConnected(false);
      setReconnectAttempts(prev => prev + 1);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log('[SocketContext] 🔄 Reconnected on attempt:', attemptNumber);
      setIsConnected(true);
      setReconnectAttempts(0);
    });

    newSocket.on('reconnect_attempt', (attemptNumber) => {
      console.log('[SocketContext] 🔄 Reconnect attempt:', attemptNumber);
      setReconnectAttempts(attemptNumber);
    });

    newSocket.on('reconnect_failed', () => {
      console.error('[SocketContext] ❌ Reconnection failed');
      setIsConnected(false);
    });

    newSocket.on('error', (error) => {
      console.error('[SocketContext] ❌ Socket error:', error);
    });

    setSocket(newSocket);

    return newSocket;
  }, [SOCKET_URL]);

  const disconnect = useCallback(() => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
    }
  }, [socket]);

  useEffect(() => {
    // DO NOT auto-connect on mount - wait for token to be refreshed by ChatPage
    // This prevents connecting with stale token from localStorage
    console.log('[SocketContext] Initialized, waiting for fresh token...');

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  useEffect(() => {
    // Handle storage event from other tabs
    const handleStorageChange = (e) => {
      if ((e.key === 'jwt_token' || e.key === 'user_data') && e.newValue) {
        console.log('[SocketContext] Storage change detected, reconnecting...');
        disconnect();
        setTimeout(() => connect(), 500);
      } else if ((e.key === 'jwt_token' || e.key === 'user_data') && !e.newValue) {
        console.log('[SocketContext] Token removed, disconnecting...');
        disconnect();
      }
    };

    // Handle custom event from same tab (login/logout/token refresh)
    const handleUserDataChanged = (e) => {
      const user = e.detail?.user;

      if (user && user.user_id) {
        console.log('[SocketContext] User data changed, reconnecting with new token...');
        disconnect();
        setTimeout(() => connect(), 500);
      } else {
        console.log('[SocketContext] User logged out, disconnecting...');
        disconnect();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('userDataChanged', handleUserDataChanged);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('userDataChanged', handleUserDataChanged);
    };
  }, [connect, disconnect]);

  const value = {
    socket,
    isConnected,
    reconnectAttempts,
    connect,
    disconnect
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export default SocketContext;
