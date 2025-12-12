import React from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';
import { useChatMessages } from '../../hooks/useChatMessages';
import { useTypingIndicator } from '../../hooks/useTypingIndicator';
import { useUserContext } from '../../context/UserContext';
import './chat-responsive.css';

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

  // Use centralized user context
  const { userId: currentUserId } = useUserContext();

  if (!room) {
    return null;
  }

  return (
    <div className="flex flex-col h-full bg-[#F8F9FA]">
      <div className="chat-header px-3 sm:px-4 py-2.5 sm:py-3 border-b border-gray-200 bg-white flex items-center space-x-2 sm:space-x-3 shadow-sm">
        {showBackButton && (
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-50 rounded-full transition-colors"
          >
            <svg
              className="h-5 w-5 text-gray-700"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>
        )}

        <div className="flex items-center space-x-2 sm:space-x-3 flex-1">
          {room.chat_partner_logo ? (
            <img
              src={room.chat_partner_logo}
              alt={room.chat_partner_name}
              className="chat-avatar-sm w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full object-cover border-2 border-gray-100"
            />
          ) : (
            <div className="chat-avatar-sm w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full bg-gradient-to-br from-[#03AC0E] to-[#02850B] flex items-center justify-center text-white font-bold text-sm sm:text-base shadow-sm">
              {room.chat_partner_name?.charAt(0).toUpperCase() || '?'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="chat-title text-sm sm:text-base font-bold text-gray-900 truncate">
              {room.chat_partner_name || 'Unknown'}
            </h2>
            <p className="chat-subtitle text-xs text-[#03AC0E] font-medium flex items-center">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-[#03AC0E] rounded-full mr-1 sm:mr-1.5 animate-pulse"></span>
              Online
            </p>
          </div>
        </div>
      </div>

      <div className="chat-message-list flex-1 overflow-y-auto bg-[#F8F9FA]">
        {error && (
          <div className="p-3 sm:p-4 bg-red-50 border-b border-red-100">
            <p className="text-red-600 text-xs sm:text-sm">{error}</p>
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
          <div className="px-3 sm:px-4 pb-2">
            <TypingIndicator users={typingUsers} />
          </div>
        )}
      </div>

      <div className="border-t border-gray-200 bg-white">
        <MessageInput
          onSendText={(text) => sendTextMessage(text, currentUserId)}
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
