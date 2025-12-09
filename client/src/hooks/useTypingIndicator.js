import { useState, useCallback, useRef, useEffect } from 'react';
import { useSocketEvent, useChatRoom } from './useSocket';

/**
 * Custom hook for managing typing indicators
 * @param {number} roomId - Chat room ID
 */
export const useTypingIndicator = (roomId) => {
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimeoutRef = useRef(null);
  const { startTyping, stopTyping } = useChatRoom(roomId);

  /**
   * Handle user typing (throttled)
   */
  const handleTyping = useCallback(() => {
    if (!roomId) return;

    // Emit typing event
    startTyping();

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Auto stop typing after 3 seconds
    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  }, [roomId, startTyping, stopTyping]);

  /**
   * Handle user stopped typing
   */
  const handleStopTyping = useCallback(() => {
    if (!roomId) return;

    // Clear timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    // Emit stop typing event
    stopTyping();
  }, [roomId, stopTyping]);

  // Listen for typing events from other users
  useSocketEvent('chat:user_typing', (data) => {
    if (data.room_id === roomId) {
      setTypingUsers(prev => {
        // Add user if not already in list
        if (!prev.find(u => u.user_id === data.user_id)) {
          return [...prev, { user_id: data.user_id, user_name: data.user_name }];
        }
        return prev;
      });
    }
  }, [roomId]);

  // Listen for stop typing events
  useSocketEvent('chat:user_stop_typing', (data) => {
    if (data.room_id === roomId) {
      setTypingUsers(prev => prev.filter(u => u.user_id !== data.user_id));
    }
  }, [roomId]);

  // Cleanup on unmount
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

  // Clear typing users when room changes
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
