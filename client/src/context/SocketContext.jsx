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
      return;
    }

    const token = localStorage.getItem('jwt_token') || localStorage.getItem('admin_token');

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
      setIsConnected(true);
      setReconnectAttempts(0);
    });

    newSocket.on('disconnect', (reason) => {
      setIsConnected(false);

      if (reason === 'io server disconnect') {
        setTimeout(() => {
          newSocket.connect();
        }, 1000);
      }
    });

    newSocket.on('connect_error', (error) => {
      setIsConnected(false);
      setReconnectAttempts(prev => prev + 1);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      setIsConnected(true);
      setReconnectAttempts(0);
    });

    newSocket.on('reconnect_attempt', (attemptNumber) => {
      setReconnectAttempts(attemptNumber);
    });

    newSocket.on('reconnect_failed', () => {
      setIsConnected(false);
    });

    newSocket.on('error', (error) => {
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
    const token = localStorage.getItem('jwt_token') || localStorage.getItem('admin_token');
    const user = localStorage.getItem('user_data');

    if (token || user) {
      connect();
    }

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  useEffect(() => {
    const handleStorageChange = (e) => {
      if ((e.key === 'jwt_token' || e.key === 'user_data') && e.newValue) {
        connect();
      } else if ((e.key === 'jwt_token' || e.key === 'user_data') && !e.newValue) {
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
