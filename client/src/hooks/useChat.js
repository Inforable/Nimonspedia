import { useState, useEffect, useCallback } from 'react';
import { nodeApi, apiPhp } from '../api/axios';
import { useSocketEvent } from './useSocket';

export const useChat = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Track current user ID - fetch from API instead of localStorage
  const [currentUserId, setCurrentUserId] = useState(null);

  // Fetch user data from API on mount
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const response = await apiPhp.get('/user/me');
        if (response.data.success && response.data.data) {
          setCurrentUserId(response.data.data.user_id);
        }
      } catch (error) {
        console.error('[useChat] Failed to fetch user data:', error);
      }
    };

    fetchUserData();
  }, []);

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
    console.log('[useChat] Fetching rooms for user:', currentUserId);

    // Clear previous data
    setRooms([]);
    setSearch('');
    setPage(1);
    setError(null);

    // Fetch rooms if user is logged in
    if (currentUserId) {
      fetchRooms('', 1);
    }
  }, [currentUserId]); // Only depend on currentUserId

  // Monitor for user changes via storage event (cross-tab) and custom event (same-tab)
  useEffect(() => {
    // Handle storage event from other tabs
    const handleStorageChange = (e) => {
      if (e.key === 'user_data' || e.key === null) {
        try {
          const userData = localStorage.getItem('user_data');
          const newUserId = userData ? JSON.parse(userData).user_id : null;

          if (newUserId !== currentUserId) {
            console.log('[useChat] User changed detected via storage event (cross-tab)');
            setCurrentUserId(newUserId);
          }
        } catch (error) {
          console.error('[useChat] Error parsing user data:', error);
        }
      }
    };

    // Handle custom event from same tab (login/logout)
    const handleUserDataChanged = (e) => {
      const newUserId = e.detail?.user?.user_id || null;

      if (newUserId !== currentUserId) {
        console.log('[useChat] User changed detected via custom event (same-tab)');
        setCurrentUserId(newUserId);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('userDataChanged', handleUserDataChanged);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('userDataChanged', handleUserDataChanged);
    };
  }, [currentUserId]);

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
