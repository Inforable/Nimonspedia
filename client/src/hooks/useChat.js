import { useState, useEffect, useCallback } from 'react';
import { nodeApi } from '../api/axios';
import { useSocketEvent } from './useSocket';

/**
 * Custom hook for managing chat rooms
 */
export const useChat = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  /**
   * Fetch chat rooms from API
   */
  const fetchRooms = useCallback(async (searchQuery = '', pageNum = 1) => {
    setLoading(true);
    setError(null);

    try {
      const response = await nodeApi.get('/chat/rooms', {
        params: {
          search: searchQuery,
          page: pageNum,
          limit: 20
        }
      });

      const { rooms: newRooms, totalPages } = response.data.data;

      if (pageNum === 1) {
        setRooms(newRooms);
      } else {
        setRooms(prev => [...prev, ...newRooms]);
      }

      setHasMore(pageNum < totalPages);
      setPage(pageNum);
    } catch (err) {
      console.error('Error fetching chat rooms:', err);
      setError(err.response?.data?.message || 'Failed to load chat rooms');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Load more rooms (pagination)
   */
  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      fetchRooms(search, page + 1);
    }
  }, [loading, hasMore, search, page, fetchRooms]);

  /**
   * Search rooms
   */
  const searchRooms = useCallback((searchQuery) => {
    setSearch(searchQuery);
    fetchRooms(searchQuery, 1);
  }, [fetchRooms]);

  /**
   * Create or get a chat room
   */
  const createChatRoom = useCallback(async (storeId, buyerId) => {
    setLoading(true);
    setError(null);

    try {
      const response = await nodeApi.post('/chat/rooms', {
        store_id: storeId,
        buyer_id: buyerId
      });

      const newRoom = response.data.data;

      // Add to rooms list if not exists
      setRooms(prev => {
        const exists = prev.find(r => r.room_id === newRoom.room_id);
        if (!exists) {
          return [newRoom, ...prev];
        }
        return prev;
      });

      return newRoom;
    } catch (err) {
      console.error('Error creating chat room:', err);
      setError(err.response?.data?.message || 'Failed to create chat room');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Update room when new message arrives (via WebSocket)
   */
  const updateRoomOnNewMessage = useCallback((roomId, lastMessageContent, lastMessageType) => {
    setRooms(prev => {
      const roomIndex = prev.findIndex(r => r.room_id === roomId);

      if (roomIndex === -1) {
        // Room not in list, refresh
        fetchRooms(search, 1);
        return prev;
      }

      const updatedRooms = [...prev];
      const room = { ...updatedRooms[roomIndex] };

      room.last_message_content = lastMessageContent;
      room.last_message_type = lastMessageType;
      room.last_message_at = new Date().toISOString();

      // Move room to top
      updatedRooms.splice(roomIndex, 1);
      updatedRooms.unshift(room);

      return updatedRooms;
    });
  }, [search, fetchRooms]);

  /**
   * Increment unread count for a room
   */
  const incrementUnread = useCallback((roomId) => {
    setRooms(prev => prev.map(room =>
      room.room_id === roomId
        ? { ...room, unread_count: parseInt(room.unread_count || 0) + 1 }
        : room
    ));
  }, []);

  /**
   * Reset unread count for a room
   */
  const resetUnread = useCallback((roomId) => {
    setRooms(prev => prev.map(room =>
      room.room_id === roomId
        ? { ...room, unread_count: 0 }
        : room
    ));
  }, []);

  // Listen for new messages via WebSocket
  useSocketEvent('chat:new_message', (data) => {
    const { message, room_id } = data;
    updateRoomOnNewMessage(room_id, message.content, message.message_type);

    // If user is not in the room, increment unread
    const currentPath = window.location.pathname;
    if (!currentPath.includes(`/chat/${room_id}`)) {
      incrementUnread(room_id);
    }
  }, [updateRoomOnNewMessage, incrementUnread]);

  // Initial load
  useEffect(() => {
    fetchRooms('', 1);
  }, []);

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
