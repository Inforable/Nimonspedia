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
  };
};

export default useSocket;
