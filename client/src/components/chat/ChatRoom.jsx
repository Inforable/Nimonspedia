import React, { useState, useEffect } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';
import { useChatMessages } from '../../hooks/useChatMessages';
import { useTypingIndicator } from '../../hooks/useTypingIndicator';

const ChatRoom = ({ room, onBack, showBackButton = false }) => {
  const {
    messages,
    loading,
    sending,
    error,
    hasMore,
    messagesEndRef,
    loadMoreMessages,
    sendTextMessage,
    sendImageMessage,
    scrollToBottom
  } = useChatMessages(room.room_id);

  const { typingUsers, handleTyping, handleStopTyping } = useTypingIndicator(room.room_id);

  // Track current user ID - must update when localStorage changes
  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      const userData = localStorage.getItem('user_data');
      if (userData) {
        const user = JSON.parse(userData);
        return user.user_id;
      }
    } catch (error) {
      console.error('[ChatRoom] Failed to parse user_data:', error);
    }
    return null;
  });

  // Listen for user data changes to update currentUserId
  useEffect(() => {
    const handleUserDataChanged = (e) => {
      const newUserId = e.detail?.user?.user_id || null;
      console.log('[ChatRoom] User data changed, updating currentUserId to:', newUserId);
      setCurrentUserId(newUserId);
    };

    window.addEventListener('userDataChanged', handleUserDataChanged);

    return () => {
      window.removeEventListener('userDataChanged', handleUserDataChanged);
    };
  }, []);

  if (!room) {
    return null;
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center space-x-3">
        {showBackButton && (
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <svg
              className="h-6 w-6 text-gray-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        )}

        <div className="flex items-center space-x-3 flex-1">
          {room.chat_partner_logo ? (
            <img
              src={room.chat_partner_logo}
              alt={room.chat_partner_name}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
              {room.chat_partner_name?.charAt(0).toUpperCase() || '?'}
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {room.chat_partner_name || 'Unknown'}
            </h2>
            <p className="text-xs text-gray-500">Online</p>
          </div>
        </div>

        <button className="p-2 hover:bg-gray-100 rounded-lg">
          <svg
            className="h-6 w-6 text-gray-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
            />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto bg-gray-50">
        {error && (
          <div className="p-4 bg-red-50 border-b border-red-100">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <MessageList
          messages={messages}
          loading={loading}
          hasMore={hasMore}
          onLoadMore={loadMoreMessages}
          messagesEndRef={messagesEndRef}
          currentUserId={currentUserId}
        />

        {typingUsers.length > 0 && (
          <div className="px-4 pb-2">
            <TypingIndicator users={typingUsers} />
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 bg-white">
        <MessageInput
          onSendText={sendTextMessage}
          onSendImage={sendImageMessage}
          onTyping={handleTyping}
          onStopTyping={handleStopTyping}
          disabled={sending}
          placeholder="Ketik pesan..."
        />
      </div>
    </div>
  );
};

export default ChatRoom;
