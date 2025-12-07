import React, { useState, useCallback } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';
import NewChatModal from './NewChatModal';

const ChatRoomList = ({ rooms, selectedRoom, onSelectRoom, loading, error }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);

  // Filter rooms based on search
  const filteredRooms = rooms.filter(room => {
    const partnerName = room.chat_partner_name || '';
    return partnerName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Format timestamp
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

  // Truncate message preview
  const truncateMessage = (content, messageType, maxLength = 50) => {
    if (messageType === 'image') {
      return '📷 Gambar';
    } else if (messageType === 'item_preview') {
      return '🏷️ Produk';
    }

    if (!content) return 'Belum ada pesan';

    return content.length > maxLength
      ? content.substring(0, maxLength) + '...'
      : content;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-gray-800">Chat</h1>
          <button
            onClick={() => setShowNewChatModal(true)}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            + Chat Baru
          </button>
        </div>

        {/* Search Box */}
        <div className="relative">
          <input
            type="text"
            placeholder="Cari percakapan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <svg
            className="absolute left-3 top-2.5 h-5 w-5 text-gray-400"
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

      {/* Room List */}
      <div className="flex-1 overflow-y-auto">
        {loading && rooms.length === 0 ? (
          // Loading skeleton
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-center space-x-3 animate-pulse">
                <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          // Error state
          <div className="p-4 text-center">
            <p className="text-red-500">{error}</p>
          </div>
        ) : filteredRooms.length === 0 ? (
          // Empty state
          <div className="p-8 text-center">
            <svg
              className="mx-auto h-16 w-16 text-gray-400 mb-3"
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
            <p className="text-gray-600 mb-4">
              {searchQuery ? 'Tidak ada percakapan yang cocok' : 'Belum ada percakapan'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => setShowNewChatModal(true)}
                className="text-blue-500 hover:text-blue-600 font-medium"
              >
                Mulai Chat
              </button>
            )}
          </div>
        ) : (
          // Room list
          <div className="divide-y divide-gray-200">
            {filteredRooms.map(room => {
              const isSelected = selectedRoom?.room_id === room.room_id;
              return (
                <button
                  key={room.room_id}
                  onClick={() => onSelectRoom(room)}
                  className={`w-full p-4 transition-colors text-left ${
                    isSelected
                      ? 'bg-gray-900 hover:bg-gray-800'
                      : 'bg-white hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    {/* Avatar */}
                    <div className="flex-shrink-0">
                      {room.chat_partner_logo ? (
                        <img
                          src={room.chat_partner_logo}
                          alt={room.chat_partner_name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                          {room.chat_partner_name?.charAt(0).toUpperCase() || '?'}
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between mb-1">
                        <h3 className={`text-sm font-semibold truncate ${
                          isSelected ? 'text-white' : 'text-gray-900'
                        }`}>
                          {room.chat_partner_name || 'Unknown'}
                        </h3>
                        <span className={`text-xs ml-2 flex-shrink-0 ${
                          isSelected ? 'text-gray-400' : 'text-gray-500'
                        }`}>
                          {formatTimestamp(room.last_message_at)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className={`text-sm truncate flex-1 ${
                          isSelected ? 'text-gray-300' : 'text-gray-600'
                        }`}>
                          {truncateMessage(
                            room.last_message_content,
                            room.last_message_type
                          )}
                        </p>
                        {room.unread_count > 0 && (
                          <span className="ml-2 bg-blue-500 text-white text-xs font-bold rounded-full px-2 py-0.5 min-w-[20px] text-center flex-shrink-0">
                            {room.unread_count > 99 ? '99+' : room.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* New Chat Modal */}
      <NewChatModal
        isOpen={showNewChatModal}
        onClose={() => setShowNewChatModal(false)}
      />
    </div>
  );
};

export default ChatRoomList;
