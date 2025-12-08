import { useEffect, useCallback } from 'react';
import { useSocketContext } from '../context/SocketContext';

export const useSocket = () => {
  const { socket, isConnected } = useSocketContext();

  const emit = useCallback((event, data) => {
    if (!socket || !isConnected) {
      return false;
    }

    socket.emit(event, data);
    return true;
  }, [socket, isConnected]);

  const on = useCallback((event, handler) => {
    if (!socket) {
      return;
    }

    socket.on(event, handler);

    return () => {
      socket.off(event, handler);
    };
  }, [socket]);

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

  const once = useCallback((event, handler) => {
    if (!socket) {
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

export const useSocketEvent = (event, handler, dependencies = []) => {
  const { socket } = useSocketContext();

  useEffect(() => {
    if (!socket || !event || !handler) {
      return;
    }

    socket.on(event, handler);

    return () => {
      socket.off(event, handler);
    };
  }, [socket, event, ...dependencies]);
};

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
