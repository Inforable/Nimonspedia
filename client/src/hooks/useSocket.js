<<<<<<< HEAD
import { useEffect, useCallback } from 'react';
import { useSocketContext } from '../context/SocketContext';

/**
 * Custom hook for using Socket.io events
 * Provides helpers for emitting and listening to socket events
 */
export const useSocket = () => {
  const { socket, isConnected } = useSocketContext();

  /**
   * Emit a socket event
   * @param {string} event - Event name
   * @param {*} data - Event data
   * @returns {boolean} Success status
   */
  const emit = useCallback((event, data) => {
    if (!socket || !isConnected) {
      console.warn('Socket not connected. Cannot emit event:', event);
      return false;
    }

    socket.emit(event, data);
    return true;
  }, [socket, isConnected]);

  /**
   * Listen to a socket event
   * @param {string} event - Event name
   * @param {Function} handler - Event handler function
   */
  const on = useCallback((event, handler) => {
    if (!socket) {
      console.warn('Socket not initialized. Cannot listen to event:', event);
      return;
    }

    socket.on(event, handler);

    // Return cleanup function
    return () => {
      socket.off(event, handler);
    };
  }, [socket]);

  /**
   * Remove event listener
   * @param {string} event - Event name
   * @param {Function} handler - Event handler function (optional)
   */
  const off = useCallback((event, handler) => {
    if (!socket) {
      return;
    }

    if (handler) {
      socket.off(event, handler);
    } else {
      socket.off(event);
    }
  }, [socket]);

  /**
   * Listen to event once
   * @param {string} event - Event name
   * @param {Function} handler - Event handler function
   */
  const once = useCallback((event, handler) => {
    if (!socket) {
      console.warn('Socket not initialized. Cannot listen to event:', event);
      return;
    }

    socket.once(event, handler);
  }, [socket]);

  return {
    socket,
    isConnected,
    emit,
    on,
    off,
    once
  };
};

/**
 * Hook to listen to socket events with automatic cleanup
 * @param {string} event - Event name
 * @param {Function} handler - Event handler function
 * @param {Array} dependencies - Dependencies for the handler
 */
export const useSocketEvent = (event, handler, dependencies = []) => {
  const { socket } = useSocketContext();

  useEffect(() => {
    if (!socket || !event || !handler) {
      return;
    }

    socket.on(event, handler);

    // Cleanup on unmount or when dependencies change
    return () => {
      socket.off(event, handler);
    };
  }, [socket, event, ...dependencies]);
};

/**
 * Hook for chat room management via socket
 * @param {number} roomId - Chat room ID
 */
export const useChatRoom = (roomId) => {
  const { emit, on, off } = useSocket();

  const joinRoom = useCallback(() => {
    if (roomId) {
      emit('chat:join_room', { room_id: roomId });
    }
  }, [roomId, emit]);

  const leaveRoom = useCallback(() => {
    if (roomId) {
      emit('chat:leave_room', { room_id: roomId });
    }
  }, [roomId, emit]);

  const sendMessage = useCallback((messageType, content, productId = null) => {
    if (!roomId) {
      console.error('Cannot send message: No room ID');
      return false;
    }

    return emit('chat:send_message', {
      room_id: roomId,
      message_type: messageType,
      content,
      product_id: productId
    });
  }, [roomId, emit]);

  const startTyping = useCallback(() => {
    if (roomId) {
      emit('chat:typing', { room_id: roomId });
    }
  }, [roomId, emit]);

  const stopTyping = useCallback(() => {
    if (roomId) {
      emit('chat:stop_typing', { room_id: roomId });
    }
  }, [roomId, emit]);

  const markAsRead = useCallback((messageId = null) => {
    if (roomId) {
      emit('chat:message_read', { room_id: roomId, message_id: messageId });
    }
  }, [roomId, emit]);

  const getUnreadCount = useCallback(() => {
    if (roomId) {
      emit('chat:get_unread_count', { room_id: roomId });
    }
  }, [roomId, emit]);

  // Auto join/leave room
  useEffect(() => {
    if (roomId) {
      joinRoom();

      return () => {
        leaveRoom();
      };
    }
  }, [roomId]);

  return {
    joinRoom,
    leaveRoom,
    sendMessage,
    startTyping,
    stopTyping,
    markAsRead,
    getUnreadCount
=======
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

/**
 * Custom hook for managing Socket.IO connection with auto-reconnect
 * @param {string} url - Socket.IO server URL
 * @returns {object} - Socket instance and connection status
 */
const useSocket = (url = 'http://localhost:8080') => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);

  useEffect(() => {
    // Initialize socket connection with auto-reconnect config
    socketRef.current = io(url, {
      path: '/socket.io/',
      transports: ['websocket', 'polling'],
      withCredentials: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity,
    });

    const socket = socketRef.current;

    // Connection event handlers
    socket.on('connect', () => {
      console.log(' Socket connected:', socket.id);
      setIsConnected(true);
      setConnectionError(null);
    });

    socket.on('disconnect', (reason) => {
      console.log(' Socket disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
      setConnectionError(error.message);
      setIsConnected(false);
    });

    socket.on('reconnect', (attemptNumber) => {
      console.log(`Socket reconnected after ${attemptNumber} attempts`);
      setIsConnected(true);
      setConnectionError(null);
    });

    socket.on('reconnect_attempt', (attemptNumber) => {
      console.log(`Socket reconnection attempt #${attemptNumber}`);
    });

    socket.on('reconnect_error', (error) => {
      console.error('Socket reconnection error:', error.message);
      setConnectionError(error.message);
    });

    socket.on('reconnect_failed', () => {
      console.error('Socket reconnection failed');
      setConnectionError('Reconnection failed');
    });

    // Cleanup on unmount
    return () => {
      if (socket) {
        socket.disconnect();
        console.log('Socket disconnected on cleanup');
      }
    };
  }, [url]);

  return {
    socket: socketRef.current,
    isConnected,
    connectionError,
>>>>>>> origin/feat/auction
  };
};

export default useSocket;
