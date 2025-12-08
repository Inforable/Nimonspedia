import { useState, useEffect, useCallback } from 'react';
import { nodeApi } from '../api/axios';
import { useSocketEvent } from './useSocket';

export const useChat = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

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
