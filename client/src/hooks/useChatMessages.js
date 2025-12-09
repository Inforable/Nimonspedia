import { useState, useEffect, useCallback, useRef } from 'react';
import { nodeApi } from '../api/axios';
import { useSocketEvent, useChatRoom } from './useSocket';

/**
 * Custom hook for managing messages in a chat room
 * @param {number} roomId - Chat room ID
 */
export const useChatMessages = (roomId) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState(null);

  const messagesEndRef = useRef(null);
  const { sendMessage: sendSocketMessage, markAsRead } = useChatRoom(roomId);

  /**
   * Fetch messages from API
   */
  const fetchMessages = useCallback(async (loadMore = false) => {
    if (!roomId) return;

    setLoading(true);
    setError(null);

    try {
      const params = {
        limit: 50
      };

      if (loadMore && cursor) {
        params.cursor = cursor;
      }

      const response = await nodeApi.get(`/chat/rooms/${roomId}/messages`, { params });

      const { messages: newMessages, hasMore: moreAvailable, nextCursor } = response.data.data;

      if (loadMore) {
        // Prepend older messages
        setMessages(prev => [...newMessages, ...prev]);
      } else {
        // Initial load
        setMessages(newMessages);
      }

      setHasMore(moreAvailable);
      setCursor(nextCursor);
    } catch (err) {
      console.error('Error fetching messages:', err);
      setError(err.response?.data?.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  }, [roomId, cursor]);

  /**
   * Load more messages (scroll up)
   */
  const loadMoreMessages = useCallback(() => {
    if (!loading && hasMore) {
      fetchMessages(true);
    }
  }, [loading, hasMore, fetchMessages]);

  /**
   * Send a text message
   */
  const sendTextMessage = useCallback(async (text) => {
    if (!text || !text.trim()) {
      return;
    }

    setSending(true);
    setError(null);

    try {
      // Send via WebSocket for real-time
      const success = sendSocketMessage('text', text.trim());

      if (!success) {
        // Fallback to REST API if socket not connected
        await nodeApi.post('/chat/messages', {
          room_id: roomId,
          message_type: 'text',
          content: text.trim()
        });
      }

      // Message will be added via WebSocket event listener
    } catch (err) {
      console.error('Error sending message:', err);
      setError(err.response?.data?.message || 'Failed to send message');
      throw err;
    } finally {
      setSending(false);
    }
  }, [roomId, sendSocketMessage]);

  /**
   * Send an image message with optional caption
   */
  const sendImageMessage = useCallback(async (imageFile, caption = '') => {
    if (!imageFile) {
      return;
    }

    setSending(true);
    setError(null);

    try {
      // Upload image first
      const formData = new FormData();
      formData.append('image', imageFile);
      if (caption) {
        formData.append('caption', caption);
      }

      const uploadResponse = await nodeApi.post('/chat/upload-image', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const { path: imagePath, caption: imageCaption } = uploadResponse.data.data;

      // Create content with image URL and caption
      const messageContent = JSON.stringify({
        url: imagePath,
        caption: imageCaption || ''
      });

      // Send image message via WebSocket
      const success = sendSocketMessage('image', messageContent);

      if (!success) {
        // Fallback to REST API
        await nodeApi.post('/chat/messages', {
          room_id: roomId,
          message_type: 'image',
          content: messageContent
        });
      }

      // Message will be added via WebSocket event listener
    } catch (err) {
      console.error('Error sending image:', err);
      setError(err.response?.data?.message || 'Failed to send image');
      throw err;
    } finally {
      setSending(false);
    }
  }, [roomId, sendSocketMessage]);

  /**
   * Send item preview message
   */
  const sendItemPreview = useCallback(async (productId, productName) => {
    if (!productId) {
      return;
    }

    setSending(true);
    setError(null);

    try {
      // Send item preview via REST API (needs product_id)
      await nodeApi.post('/chat/messages', {
        room_id: roomId,
        message_type: 'item_preview',
        content: productName || 'Product',
        product_id: productId
      });

      // Message will be added via WebSocket event listener
    } catch (err) {
      console.error('Error sending item preview:', err);
      setError(err.response?.data?.message || 'Failed to send item preview');
      throw err;
    } finally {
      setSending(false);
    }
  }, [roomId]);

  /**
   * Scroll to bottom of messages
   */
  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  /**
   * Mark messages as read when room is opened
   */
  const markMessagesAsRead = useCallback(async () => {
    if (!roomId) return;

    try {
      await nodeApi.put(`/chat/rooms/${roomId}/read`);
      markAsRead();
    } catch (err) {
      console.error('Error marking messages as read:', err);
    }
  }, [roomId, markAsRead]);

  // Listen for new messages via WebSocket
  useSocketEvent('chat:new_message', (data) => {
    if (data.room_id === roomId) {
      setMessages(prev => {
        // Check if message already exists
        const exists = prev.find(m => m.message_id === data.message.message_id);
        if (exists) {
          return prev;
        }
        return [...prev, data.message];
      });

      // Auto scroll to bottom for new messages
      setTimeout(() => scrollToBottom(true), 100);

      // Mark as read
      markMessagesAsRead();
    }
  }, [roomId, scrollToBottom, markMessagesAsRead]);

  // Listen for messages read event
  useSocketEvent('chat:messages_read', (data) => {
    if (data.room_id === roomId) {
      setMessages(prev => prev.map(msg => ({
        ...msg,
        is_read: true
      })));
    }
  }, [roomId]);

  // Initial load
  useEffect(() => {
    if (roomId) {
      setMessages([]);
      setCursor(null);
      setHasMore(true);
      fetchMessages(false);

      // Mark as read when opening room
      setTimeout(() => markMessagesAsRead(), 500);
    }
  }, [roomId]);

  // Auto-scroll on initial load
  useEffect(() => {
    if (messages.length > 0 && !cursor) {
      setTimeout(() => scrollToBottom(false), 100);
    }
  }, [messages.length, cursor]);

  return {
    messages,
    loading,
    sending,
    error,
    hasMore,
    messagesEndRef,
    fetchMessages,
    loadMoreMessages,
    sendTextMessage,
    sendImageMessage,
    sendItemPreview,
    scrollToBottom,
    markMessagesAsRead
  };
};

export default useChatMessages;
