import React, { useState, useEffect, useRef } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import TypingIndicator from './TypingIndicator';
import { useChatMessages } from '../../hooks/useChatMessages';
import { useTypingIndicator } from '../../hooks/useTypingIndicator';
import { apiPhp } from '../../api/axios';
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

  // Track current user ID - fetch from API instead of localStorage
  const [currentUserId, setCurrentUserId] = useState(null);

  // Dropdown menu state
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Fetch user data from API on mount
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        console.log('[ChatRoom] Fetching user data from API...');
        const response = await apiPhp.get('/user/me');
        if (response.data.success && response.data.data) {
          const userId = response.data.data.user_id;
          console.log('[ChatRoom] Setting currentUserId to:', userId);
          setCurrentUserId(userId);
        }
      } catch (error) {
        console.error('[ChatRoom] Failed to fetch user data:', error);
      }
    };

    fetchUserData();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleClearChat = () => {
    // TODO: Implement clear chat functionality
    alert('Clear chat functionality - coming soon!');
    setIsMenuOpen(false);
  };

  const handleBlockUser = () => {
    // TODO: Implement block user functionality
    alert('Block user functionality - coming soon!');
    setIsMenuOpen(false);
  };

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

        <div className="relative" ref={menuRef}>
          <button
            onClick={toggleMenu}
            className="p-1.5 sm:p-2 hover:bg-gray-50 rounded-full transition-colors"
            aria-label="Chat options"
          >
            <svg
              className="chat-icon-md h-4 w-4 sm:h-5 sm:w-5 text-gray-700"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
              />
            </svg>
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 sm:w-72 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-100 z-50 p-3 overflow-hidden animate-fade-in">
              <button
                onClick={handleClearChat}
                className="w-full text-left p-4 mb-2 bg-white hover:bg-blue-50/50 active:bg-blue-100/50 rounded-xl border-2 border-blue-300 hover:border-blue-400 transition-all flex items-center gap-4 group"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 group-hover:from-blue-200 group-hover:to-indigo-200 flex items-center justify-center transition-all flex-shrink-0 shadow-sm">
                  <svg className="h-6 w-6 text-blue-700 group-hover:text-blue-800" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <span className="font-bold text-lg text-gray-900 group-hover:text-blue-900">Delete Chat</span>
              </button>

              <button
                onClick={handleBlockUser}
                className="w-full text-left p-4 bg-white hover:bg-blue-50/50 active:bg-blue-100/50 rounded-xl border-2 border-blue-300 hover:border-blue-400 transition-all flex items-center gap-4 group"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 group-hover:from-blue-200 group-hover:to-indigo-200 flex items-center justify-center transition-all flex-shrink-0 shadow-sm">
                  <svg className="h-6 w-6 text-blue-700 group-hover:text-blue-800" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                </div>
                <span className="font-bold text-lg text-gray-900 group-hover:text-blue-900">Block User</span>
              </button>
            </div>
          )}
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
