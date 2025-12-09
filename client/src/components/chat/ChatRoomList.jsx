import React, { useState, useCallback, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';
import NewChatModal from './NewChatModal';
import { apiPhp } from '../../api/axios';
import './chat-responsive.css';

const ChatRoomList = ({ rooms, selectedRoom, onSelectRoom, loading, error, isConnected }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    // Fetch user data from server instead of localStorage
    const fetchUserData = async () => {
      try {
        console.log('[ChatRoomList] Fetching user data from /user/me...');
        const response = await apiPhp.get('/user/me');
        console.log('[ChatRoomList] API Response:', response.data);
        if (response.data.success && response.data.data) {
          console.log('[ChatRoomList] Setting userRole to:', response.data.data.role);
          setUserRole(response.data.data.role);
        } else {
          console.warn('[ChatRoomList] API response not successful or no data');
        }
      } catch (error) {
        console.error('[ChatRoomList] Error fetching user data:', error);
        // Fallback to localStorage for backward compatibility
        const userStr = localStorage.getItem('user_data');
        if (userStr) {
          try {
            const user = JSON.parse(userStr);
            console.log('[ChatRoomList] Fallback to localStorage, role:', user.role);
            setUserRole(user.role);
          } catch (e) {
            console.error('[ChatRoomList] Error parsing user data:', e);
          }
        } else {
          console.warn('[ChatRoomList] No user_data in localStorage either');
        }
      }
    };

    fetchUserData();
  }, []);

  const filteredRooms = rooms.filter(room => {
    const partnerName = room.chat_partner_name || '';
    return partnerName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';

    try {
      return formatDistanceToNow(new Date(timestamp), {
        addSuffix: true,
        locale: id
      });
    } catch (e) {
      return '';
    }
  };

  const truncateMessage = (content, messageType, maxLength = 40) => {
    if (messageType === 'image') {
      return (
        <span className="flex items-center">
          <svg className="w-3.5 h-3.5 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Gambar
        </span>
      );
    } else if (messageType === 'item_preview') {
      return (
        <span className="flex items-center">
          <svg className="w-3.5 h-3.5 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          Produk
        </span>
      );
    }

    if (!content) return 'Mulai percakapan...';

    return content.length > maxLength
      ? content.substring(0, maxLength) + '...'
      : content;
  };

  return (
    <div className="chat-sidebar flex flex-col h-full bg-white">
      <div className="p-3 sm:p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div>
            <h1 className="chat-title text-lg sm:text-xl font-bold text-gray-900">Chat</h1>
            {isConnected && (
              <p className="chat-subtitle text-xs text-[#03AC0E] font-medium flex items-center mt-0.5">
                <span className="w-1.5 h-1.5 bg-[#03AC0E] rounded-full mr-1.5"></span>
                Terhubung
              </p>
            )}
          </div>
          {userRole === 'BUYER' && (
            <button
              onClick={() => setShowNewChatModal(true)}
              className="chat-new-button bg-[#03AC0E] hover:bg-[#02850B] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow-md transform hover:scale-105 active:scale-95"
            >
              + Chat Baru
            </button>
          )}
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder="Cari percakapan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="chat-search-input w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2 sm:py-2.5 border border-gray-200 bg-white text-gray-900 placeholder-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#03AC0E] focus:border-transparent text-xs sm:text-sm transition-all duration-200"
          />
          <svg
            className="chat-icon-md absolute left-2.5 sm:left-3 top-2 sm:top-2.5 h-4 w-4 sm:h-5 sm:w-5 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-[#1a1a1a]">
        {loading && rooms.length === 0 ? (
          <div className="p-3 space-y-2">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-center space-x-3 p-3 animate-pulse">
                <div className="w-12 h-12 bg-gradient-to-br from-gray-700 to-gray-600 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gradient-to-r from-gray-700 to-gray-600 rounded w-3/4"></div>
                  <div className="h-3 bg-gradient-to-r from-gray-700 to-gray-600 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-4 text-center">
            <div className="w-16 h-16 mx-auto mb-3 bg-red-900/20 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-red-400 text-sm font-medium">{error}</p>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-20 h-20 mx-auto mb-4 bg-[#2a2a2a] rounded-full flex items-center justify-center">
              <svg
                className="h-10 w-10 text-gray-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <p className="text-gray-300 font-medium mb-1">
              {searchQuery ? 'Tidak ada percakapan yang cocok' : 'Belum ada percakapan'}
            </p>
            <p className="text-gray-500 text-sm mb-4">
              {searchQuery ? 'Coba kata kunci lain' : 'Mulai chat dengan seller atau buyer'}
            </p>
            {!searchQuery && userRole === 'BUYER' && (
              <button
                onClick={() => setShowNewChatModal(true)}
                className="text-[#03AC0E] hover:text-[#02850B] font-semibold text-sm transition-colors duration-200"
              >
                Mulai Chat Sekarang
              </button>
            )}
          </div>
        ) : (
          <div>
            {filteredRooms.map(room => {
              const isSelected = selectedRoom?.room_id === room.room_id;
              return (
                <button
                  key={room.room_id}
                  onClick={() => onSelectRoom(room)}
                  className={`chat-room-item w-full p-2.5 sm:p-3 transition-all duration-200 text-left border-b transform focus:outline-none ${
                    isSelected
                      ? 'bg-[#2a2a2a] border-[#3a3a3a] hover:bg-[#2f2f2f]'
                      : 'bg-[#1a1a1a] border-[#2a2a2a] hover:bg-[#222222]'
                  }`}
                >
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    <div className="flex-shrink-0 relative">
                      {room.chat_partner_logo ? (
                        <img
                          src={room.chat_partner_logo}
                          alt={room.chat_partner_name}
                          className={`chat-avatar-md w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full object-cover transition-all duration-200 ${
                            isSelected ? 'ring-2 ring-[#03AC0E]' : ''
                          }`}
                        />
                      ) : (
                        <div className={`chat-avatar-md w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full bg-gradient-to-br from-[#03AC0E] to-[#02850B] flex items-center justify-center text-white font-bold text-sm sm:text-base shadow-sm transition-all duration-200 ${
                          isSelected ? 'ring-2 ring-[#03AC0E]' : ''
                        }`}>
                          {room.chat_partner_name?.charAt(0).toUpperCase() || '?'}
                        </div>
                      )}
                      {room.unread_count > 0 && (
                        <div className="absolute -top-1 -right-1 min-w-[18px] sm:min-w-[20px] h-4 sm:h-5 bg-[#FF6B6B] text-white text-[10px] sm:text-xs font-bold rounded-full flex items-center justify-center shadow-md px-1 sm:px-1.5 animate-pulse">
                          {room.unread_count > 9 ? '9+' : room.unread_count}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <h3 className={`chat-username text-xs sm:text-sm font-bold truncate transition-colors duration-200 ${
                          isSelected ? 'text-white' : room.unread_count > 0 ? 'text-white' : 'text-gray-200'
                        }`}>
                          {room.chat_partner_name || 'Unknown'}
                        </h3>
                        <span className={`chat-timestamp text-[10px] sm:text-xs ml-2 flex-shrink-0 transition-colors duration-200 ${
                          isSelected ? 'text-gray-300' : room.unread_count > 0 ? 'text-[#03AC0E] font-medium' : 'text-gray-400'
                        }`}>
                          {formatTimestamp(room.last_message_at)}
                        </span>
                      </div>
                      <p className={`chat-message-text text-[10px] sm:text-xs truncate transition-colors duration-200 flex items-center ${
                        isSelected ? 'text-gray-300' : room.unread_count > 0 ? 'text-gray-300 font-medium' : 'text-gray-500'
                      }`}>
                        {truncateMessage(
                          room.last_message_content,
                          room.last_message_type
                        )}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {userRole === 'BUYER' && (
        <NewChatModal
          isOpen={showNewChatModal}
          onClose={() => setShowNewChatModal(false)}
        />
      )}
    </div>
  );
};

export default ChatRoomList;
