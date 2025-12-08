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

    // BUYER & SELLER: Menggunakan PHP session cookies (withCredentials: true)
    // ADMIN: Menggunakan JWT token dari localStorage (admin_token)
    const adminToken = localStorage.getItem('admin_token');

    console.log('[SocketContext] 🔌 Connecting to WebSocket...', {
      url: SOCKET_URL,
      authMethod: adminToken ? 'JWT (Admin)' : 'PHP Session (Buyer/Seller)',
      hasAdminToken: !!adminToken
    });

    const socketOptions = {
      transports: ['websocket', 'polling'],
      withCredentials: true, // PENTING: Untuk mengirim PHP session cookies
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    };

    // Hanya tambahkan token jika admin
    if (adminToken) {
      socketOptions.auth = {
        token: adminToken
      };
    }

    const newSocket = io(SOCKET_URL, socketOptions);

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
    // For BUYER/SELLER: Auto-connect immediately (using PHP session cookies)
    // For ADMIN: Wait for token to be set (manual connect from AdminPage)
    const adminToken = localStorage.getItem('admin_token');

    if (!adminToken) {
      console.log('[SocketContext] No admin token, auto-connecting with PHP session...');
      connect();
    } else {
      console.log('[SocketContext] Admin token found, waiting for explicit connect...');
    }

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [connect]);

  useEffect(() => {
    // Handle storage event from other tabs (hanya untuk admin_token)
    const handleStorageChange = (e) => {
      if (e.key === 'admin_token' && e.newValue) {
        console.log('[SocketContext] Admin token change detected, reconnecting...');
        disconnect();
        setTimeout(() => connect(), 500);
      } else if (e.key === 'admin_token' && !e.newValue) {
        console.log('[SocketContext] Admin token removed, disconnecting...');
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
