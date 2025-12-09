import { useState, useEffect, useCallback, useRef } from 'react';
import { nodeApi } from '../api/axios';
import { useSocketEvent, useChatRoom } from './useSocket';

export const useChatMessages = (roomId) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState(null);

  const messagesEndRef = useRef(null);
  const { sendMessage: sendSocketMessage, markAsRead } = useChatRoom(roomId);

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
        setMessages(prev => [...newMessages, ...prev]);
      } else {
        setMessages(newMessages);
      }

      setHasMore(moreAvailable);
      setCursor(nextCursor);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  }, [roomId, cursor]);

  const loadMoreMessages = useCallback(() => {
    if (!loading && hasMore) {
      fetchMessages(true);
    }
  }, [loading, hasMore, fetchMessages]);

  const sendTextMessage = useCallback(async (text) => {
    if (!text || !text.trim()) {
      return;
    }

    setSending(true);
    setError(null);

    try {
      const success = sendSocketMessage('text', text.trim());

      if (!success) {
        await nodeApi.post('/chat/messages', {
          room_id: roomId,
          message_type: 'text',
          content: text.trim()
        });
      }

    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message');
      throw err;
    } finally {
      setSending(false);
    }
  }, [roomId, sendSocketMessage]);

  const sendImageMessage = useCallback(async (imageFile, caption = '') => {
    if (!imageFile) {
      return;
    }

    setSending(true);
    setError(null);

    try {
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

      const messageContent = JSON.stringify({
        url: imagePath,
        caption: imageCaption || ''
      });

      const success = sendSocketMessage('image', messageContent);

      if (!success) {
        await nodeApi.post('/chat/messages', {
          room_id: roomId,
          message_type: 'image',
          content: messageContent
        });
      }

    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send image');
      throw err;
    } finally {
      setSending(false);
    }
  }, [roomId, sendSocketMessage]);

  const sendItemPreview = useCallback(async (productId, productName) => {
    if (!productId) {
      return;
    }

    setSending(true);
    setError(null);

    try {
      await nodeApi.post('/chat/messages', {
        room_id: roomId,
        message_type: 'item_preview',
        content: productName || 'Product',
        product_id: productId
      });

    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send item preview');
      throw err;
    } finally {
      setSending(false);
    }
  }, [roomId]);

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  const markMessagesAsRead = useCallback(async () => {
    if (!roomId) return;

    try {
      await nodeApi.put(`/chat/rooms/${roomId}/read`);
      markAsRead();
    } catch (err) {
    }
  }, [roomId, markAsRead]);

  useSocketEvent('chat:new_message', (data) => {
    if (data.room_id === roomId) {
      setMessages(prev => {
        const exists = prev.find(m => m.message_id === data.message.message_id);
        if (exists) {
          return prev;
        }
        return [...prev, data.message];
      });

      setTimeout(() => scrollToBottom(true), 100);

      markMessagesAsRead();
    }
  }, [roomId, scrollToBottom, markMessagesAsRead]);

  useSocketEvent('chat:messages_read', (data) => {
    if (data.room_id === roomId) {
      setMessages(prev => prev.map(msg => ({
        ...msg,
        is_read: true
      })));
    }
  }, [roomId]);

  useEffect(() => {
    if (roomId) {
      // Don't clear messages immediately to prevent flickering
      // They will be replaced when new messages are fetched
      setCursor(null);
      setHasMore(true);
      fetchMessages(false);

      setTimeout(() => markMessagesAsRead(), 500);
    }
  }, [roomId, fetchMessages, markMessagesAsRead]);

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
