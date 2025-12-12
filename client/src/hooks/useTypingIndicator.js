import { useState, useCallback, useRef, useEffect } from 'react';
import { useSocketEvent, useChatRoom } from './useSocket';

export const useTypingIndicator = (roomId) => {
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimeoutRef = useRef(null);
  const { startTyping, stopTyping } = useChatRoom(roomId);

  const handleTyping = useCallback(() => {
    if (!roomId) return;

    startTyping();

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  }, [roomId, startTyping, stopTyping]);

  const handleStopTyping = useCallback(() => {
    if (!roomId) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    stopTyping();
  }, [roomId, stopTyping]);

  useSocketEvent('chat:user_typing', (data) => {
    if (data.room_id === roomId) {
      setTypingUsers(prev => {
        if (!prev.find(u => u.user_id === data.user_id)) {
          return [...prev, { user_id: data.user_id, user_name: data.user_name }];
        }
        return prev;
      });
    }
  }, [roomId]);

  useSocketEvent('chat:user_stop_typing', (data) => {
    if (data.room_id === roomId) {
      setTypingUsers(prev => prev.filter(u => u.user_id !== data.user_id));
    }
  }, [roomId]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (roomId) {
        stopTyping();
      }
    };
  }, [roomId, stopTyping]);

  useEffect(() => {
    setTypingUsers([]);
  }, [roomId]);

  return {
    typingUsers,
    handleTyping,
    handleStopTyping,
    isTyping: typingUsers.length > 0
  };
};

export default useTypingIndicator;
