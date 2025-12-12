import { useState, useEffect, useCallback, useRef } from 'react';
import { nodeApi } from '../api/axios';
import { useSocketEvent, useChatRoom } from './useSocket';
import { useToast } from '../context/ToastContext';

export const useChatMessages = (roomId) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState(null);
  const [optimisticMessages, setOptimisticMessages] = useState([]); // Track optimistic messages

  const messagesEndRef = useRef(null);
  const { sendMessage: sendSocketMessage, markAsRead } = useChatRoom(roomId);
  const { error: showError } = useToast();

  // Helper function to normalize message format from camelCase to snake_case
  const normalizeMessage = (msg) => ({
    message_id: msg.messageId || msg.message_id,
    room_id: msg.roomId || msg.room_id,
    sender_id: msg.senderId || msg.sender_id,
    sender_name: msg.senderName || msg.sender_name,
    content: msg.content,
    message_type: msg.type || msg.messageType || msg.message_type,
    product_id: msg.productId || msg.product_id,
    is_read: msg.isRead !== undefined ? msg.isRead : msg.is_read,
    created_at: msg.createdAt || msg.created_at,
    // Handle nested product object or flat properties
    product_name: msg.product?.name || msg.product_name,
    product_image: msg.product?.image || msg.product_image,
    product_price: msg.product?.price || msg.product_price
  });

  // Fetch messages function - separated from useCallback to avoid dependency issues
  const fetchMessages = useCallback(async (loadMore = false, currentCursor = null) => {
    if (!roomId) return;

    console.log('[useChatMessages] Fetching messages:', { roomId, loadMore, currentCursor });
    setLoading(true);
    setError(null);

    try {
      const params = {
        limit: 50
      };

      // Use provided cursor or fall back to state cursor
      if (loadMore && (currentCursor || cursor)) {
        params.cursor = currentCursor || cursor;
      }

      const response = await nodeApi.get(`/chat/rooms/${roomId}/messages`, { params });

      const { messages: newMessages, hasMore: moreAvailable, nextCursor } = response.data.data;

      console.log('[useChatMessages] Fetched messages:', { count: newMessages.length, hasMore: moreAvailable, nextCursor });

      // Normalize message format to snake_case
      const normalizedMessages = newMessages.map(normalizeMessage);

      if (loadMore) {
        setMessages(prev => [...normalizedMessages, ...prev]);
      } else {
        setMessages(normalizedMessages);
      }

      setHasMore(moreAvailable);
      setCursor(nextCursor);
    } catch (err) {
      console.error('[useChatMessages] Error fetching messages:', err);
      const errorMsg = err.response?.data?.message || 'Gagal memuat pesan';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [roomId, cursor, showError]);

  const loadMoreMessages = useCallback(() => {
    if (!loading && hasMore) {
      fetchMessages(true);
    }
  }, [loading, hasMore, fetchMessages]);

  const sendTextMessage = useCallback(async (text, currentUserId) => {
    if (!text || !text.trim()) {
      return;
    }

    setSending(true);
    setError(null);
    
    // Create optimistic message
    const optimisticId = `optimistic_${Date.now()}_${Math.random()}`;
    const optimisticMessage = {
      message_id: optimisticId,
      room_id: roomId,
      message_type: 'text',
      content: text.trim(),
      created_at: new Date().toISOString(),
      is_read: false,
      sender_id: currentUserId,
      _optimistic: true
    };
    
    // Add optimistic message to state
    setOptimisticMessages(prev => [...prev, optimisticMessage]);
    setMessages(prev => [...prev, optimisticMessage]);

    try {
      const success = sendSocketMessage('text', text.trim());

      if (!success) {
        await nodeApi.post('/chat/messages', {
          room_id: roomId,
          message_type: 'text',
          content: text.trim()
        });
      }
      
      // Don't remove optimistic message here - let WebSocket event replace it

    } catch (err) {
      // Rollback: Remove optimistic message on error
      setOptimisticMessages(prev => prev.filter(m => m.message_id !== optimisticId));
      setMessages(prev => prev.filter(m => m.message_id !== optimisticId));
      
      const errorMsg = err.response?.data?.message || 'Gagal mengirim pesan';
      setError(errorMsg);
      showError(errorMsg);
      throw err;
    } finally {
      setSending(false);
    }
  }, [roomId, sendSocketMessage, showError]);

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
      const errorMsg = err.response?.data?.message || 'Gagal mengirim gambar';
      setError(errorMsg);
      showError(errorMsg);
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
      // Normalize the new message
      const normalizedMessage = {
        message_id: data.message.messageId || data.message.message_id,
        room_id: data.message.roomId || data.message.room_id,
        sender_id: data.message.senderId || data.message.sender_id,
        sender_name: data.message.senderName || data.message.sender_name,
        content: data.message.content,
        message_type: data.message.type || data.message.messageType || data.message.message_type,
        product_id: data.message.productId || data.message.product_id,
        is_read: data.message.isRead !== undefined ? data.message.isRead : data.message.is_read,
        created_at: data.message.createdAt || data.message.created_at,
        product_name: data.message.product?.name || data.message.product_name,
        product_image: data.message.product?.image || data.message.product_image,
        product_price: data.message.product?.price || data.message.product_price
      };

      setMessages(prev => {
        // Remove optimistic message if exists and replace with real message
        const filtered = prev.filter(m => !m._optimistic);
        const exists = filtered.find(m => m.message_id === normalizedMessage.message_id);
        if (exists) {
          return filtered;
        }
        return [...filtered, normalizedMessage];
      });

      // Remove from optimistic list
      setOptimisticMessages(prev => prev.filter(m => m.room_id !== roomId));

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

  // Fetch initial messages when room changes
  useEffect(() => {
    if (!roomId) return;

    console.log('[useChatMessages] Room changed, fetching initial messages:', roomId);

    // Reset state for new room
    setMessages([]);
    setCursor(null);
    setHasMore(true);

    // Fetch initial messages inline to avoid dependency issues
    const fetchInitialMessages = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await nodeApi.get(`/chat/rooms/${roomId}/messages`, {
          params: { limit: 50 }
        });

        const { messages: newMessages, hasMore: moreAvailable, nextCursor } = response.data.data;

        console.log('[useChatMessages] Fetched initial messages:', { count: newMessages.length, hasMore: moreAvailable });

        // Normalize message format to snake_case
        const normalizedMessages = newMessages.map(msg => ({
          message_id: msg.messageId || msg.message_id,
          room_id: msg.roomId || msg.room_id,
          sender_id: msg.senderId || msg.sender_id,
          sender_name: msg.senderName || msg.sender_name,
          content: msg.content,
          message_type: msg.type || msg.messageType || msg.message_type,
          product_id: msg.productId || msg.product_id,
          is_read: msg.isRead !== undefined ? msg.isRead : msg.is_read,
          created_at: msg.createdAt || msg.created_at,
          product_name: msg.product?.name || msg.product_name,
          product_image: msg.product?.image || msg.product_image,
          product_price: msg.product?.price || msg.product_price
        }));

        setMessages(normalizedMessages);
        setHasMore(moreAvailable);
        setCursor(nextCursor);

        // Mark messages as read after loading
        setTimeout(() => markMessagesAsRead(), 500);
      } catch (err) {
        console.error('[useChatMessages] Error fetching initial messages:', err);
        const errorMsg = err.response?.data?.message || 'Gagal memuat pesan';
        setError(errorMsg);
        showError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialMessages();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]); // Only depend on roomId for initial load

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
