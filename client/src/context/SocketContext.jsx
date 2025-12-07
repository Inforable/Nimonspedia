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

  // WebSocket server URL - adjust based on environment
  const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

  const connect = useCallback(() => {
    // Don't create new connection if already connected
    if (socket?.connected) {
      console.log('Socket already connected');
      return;
    }

    console.log('Connecting to WebSocket server...');

    // Get authentication token (JWT token for regular users or admin token)
    const token = localStorage.getItem('jwt_token') || localStorage.getItem('admin_token');

    // Create socket connection
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true, // Important for session cookies
      auth: {
        token: token || undefined
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    // Connection event handlers
    newSocket.on('connect', () => {
      console.log('✓ Connected to WebSocket server:', newSocket.id);
      setIsConnected(true);
      setReconnectAttempts(0);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('✗ Disconnected from WebSocket server:', reason);
      setIsConnected(false);

      // Auto-reconnect on certain disconnect reasons
      if (reason === 'io server disconnect') {
        // Server disconnected, need to reconnect manually
        setTimeout(() => {
          newSocket.connect();
        }, 1000);
      }
    });

    newSocket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error.message);
      setIsConnected(false);
      setReconnectAttempts(prev => prev + 1);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log('Reconnected after', attemptNumber, 'attempts');
      setIsConnected(true);
      setReconnectAttempts(0);
    });

    newSocket.on('reconnect_attempt', (attemptNumber) => {
      console.log('Reconnection attempt', attemptNumber);
      setReconnectAttempts(attemptNumber);
    });

    newSocket.on('reconnect_failed', () => {
      console.error('Failed to reconnect to WebSocket server');
      setIsConnected(false);
    });

    // Global error handler
    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    setSocket(newSocket);

    return newSocket;
  }, [SOCKET_URL]);

  const disconnect = useCallback(() => {
    if (socket) {
      console.log('Disconnecting from WebSocket server...');
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
    }
  }, [socket]);

  // Connect on mount if user is authenticated
  useEffect(() => {
    // Check if user is logged in (check for JWT token or user data)
    const token = localStorage.getItem('jwt_token') || localStorage.getItem('admin_token');
    const user = localStorage.getItem('user_data');

    if (token || user) {
      connect();
    }

    // Cleanup on unmount
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []); // Only run once on mount

  // Reconnect when user logs in
  useEffect(() => {
    const handleStorageChange = (e) => {
      if ((e.key === 'jwt_token' || e.key === 'user_data') && e.newValue) {
        // User logged in
        connect();
      } else if ((e.key === 'jwt_token' || e.key === 'user_data') && !e.newValue) {
        // User logged out
        disconnect();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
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
