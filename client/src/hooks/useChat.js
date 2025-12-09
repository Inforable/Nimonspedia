import { useState, useEffect, useCallback } from 'react';
import { nodeApi } from '../api/axios';
import { useSocketEvent } from './useSocket';
import { useUserContext } from '../context/UserContext';

export const useChat = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Use centralized user context
  const { userId: currentUserId } = useUserContext();

  const fetchRooms = useCallback(async (searchQuery = '', pageNum = 1) => {
    setLoading(true);
    setError(null);

    try {
      console.log('[useChat] Fetching rooms with params:', {
        search: searchQuery,
        page: pageNum,
        limit: 20
      });

      const response = await nodeApi.get('/chat/rooms', {
        params: {
          search: searchQuery,
          page: pageNum,
          limit: 20
        }
      });

      const { rooms: newRooms, totalPages } = response.data.data;

      console.log('[useChat] Fetched rooms:', {
        count: newRooms.length,
        rooms: newRooms.map(r => ({
          room_id: r.room_id,
          partner_name: r.chat_partner_name,
          buyer_id: r.buyer_id,
          store_id: r.store_id
        }))
      });

      if (pageNum === 1) {
        setRooms(newRooms);
      } else {
        setRooms(prev => [...prev, ...newRooms]);
      }

      setHasMore(pageNum < totalPages);
      setPage(pageNum);
    } catch (err) {
      console.error('[useChat] Error fetching rooms:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Failed to load chat rooms');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchRooms(search, page + 1);
    }
  }, [loading, hasMore, search, page, fetchRooms]);

  const searchRooms = useCallback((searchQuery) => {
    setSearch(searchQuery);
    fetchRooms(searchQuery, 1);
  }, [fetchRooms]);

  const createChatRoom = useCallback(async (storeId, buyerId) => {
    setLoading(true);
    setError(null);

    try {
      const response = await nodeApi.post('/chat/rooms', {
        store_id: storeId,
        buyer_id: buyerId
      });

      const newRoom = response.data.data;

      setRooms(prev => {
        const exists = prev.find(r => r.room_id === newRoom.room_id);
        if (!exists) {
          return [newRoom, ...prev];
        }
        return prev;
      });

      return newRoom;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create chat room');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateRoomOnNewMessage = useCallback((roomId, lastMessageContent, lastMessageType) => {
    setRooms(prev => {
      const roomIndex = prev.findIndex(r => r.room_id === roomId);

      if (roomIndex === -1) {
        fetchRooms(search, 1);
        return prev;
      }

      const updatedRooms = [...prev];
      const room = { ...updatedRooms[roomIndex] };

      room.last_message_content = lastMessageContent;
      room.last_message_type = lastMessageType;
      room.last_message_at = new Date().toISOString();

      updatedRooms.splice(roomIndex, 1);
      updatedRooms.unshift(room);

      return updatedRooms;
    });
  }, [search, fetchRooms]);

  const incrementUnread = useCallback((roomId) => {
    setRooms(prev => prev.map(room =>
      room.room_id === roomId
        ? { ...room, unread_count: parseInt(room.unread_count || 0) + 1 }
        : room
    ));
  }, []);

  const resetUnread = useCallback((roomId) => {
    setRooms(prev => prev.map(room =>
      room.room_id === roomId
        ? { ...room, unread_count: 0 }
        : room
    ));
  }, []);

  useSocketEvent('chat:new_message', (data) => {
    const { message, room_id } = data;
    updateRoomOnNewMessage(room_id, message.content, message.message_type);

    const currentPath = window.location.pathname;
    if (!currentPath.includes(`/chat/${room_id}`)) {
      incrementUnread(room_id);
    }
  }, [updateRoomOnNewMessage, incrementUnread]);

  // Fetch rooms when user ID changes
  useEffect(() => {
    // Only proceed if we have a user ID (user context has loaded)
    if (!currentUserId) {
      console.log('[useChat] Waiting for user context to load...');
      return;
    }

    console.log('[useChat] Fetching rooms for user:', currentUserId);

    // Clear previous data
    setRooms([]);
    setSearch('');
    setPage(1);
    setError(null);

    // Fetch rooms
    fetchRooms('', 1);
  }, [currentUserId, fetchRooms]);

  return {
    rooms,
    loading,
    error,
    search,
    hasMore,
    searchRooms,
    loadMore,
    createChatRoom,
    refreshRooms: () => fetchRooms(search, 1),
    resetUnread,
    incrementUnread
  };
};

export default useChat;
