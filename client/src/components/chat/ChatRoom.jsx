import React, { useState, useEffect, useRef } from 'react';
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

  // Dropdown menu state
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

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

  const handleReportUser = () => {
    // TODO: Implement report user functionality
    alert('Report user functionality - coming soon!');
    setIsMenuOpen(false);
  };

  if (!room) {
    return null;
  }

  return (
    <div className="flex flex-col h-full bg-[#F8F9FA]">
      <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center space-x-3 shadow-sm">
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

        <div className="flex items-center space-x-3 flex-1">
          {room.chat_partner_logo ? (
            <img
              src={room.chat_partner_logo}
              alt={room.chat_partner_name}
              className="w-11 h-11 rounded-full object-cover border-2 border-gray-100"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#03AC0E] to-[#02850B] flex items-center justify-center text-white font-bold text-base shadow-sm">
              {room.chat_partner_name?.charAt(0).toUpperCase() || '?'}
            </div>
          )}
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {room.chat_partner_name || 'Unknown'}
            </h2>
            <p className="text-xs text-[#03AC0E] font-medium flex items-center">
              <span className="w-2 h-2 bg-[#03AC0E] rounded-full mr-1.5 animate-pulse"></span>
              Online
            </p>
          </div>
        </div>

        <div className="relative" ref={menuRef}>
          <button
            onClick={toggleMenu}
            className="p-2 hover:bg-gray-50 rounded-full transition-colors"
            aria-label="Chat options"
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
                d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"
              />
            </svg>
          </button>

          {isMenuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-gray-100 z-50 py-2 overflow-hidden">
              <button
                onClick={handleClearChat}
                className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-sm text-gray-700 flex items-center space-x-3 transition-colors"
              >
                <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span className="font-medium">Hapus Chat</span>
              </button>

              <button
                onClick={handleBlockUser}
                className="w-full text-left px-4 py-2.5 hover:bg-gray-50 text-sm text-gray-700 flex items-center space-x-3 transition-colors"
              >
                <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
                <span className="font-medium">Blokir Pengguna</span>
              </button>

              <div className="border-t border-gray-100 my-1"></div>

              <button
                onClick={handleReportUser}
                className="w-full text-left px-4 py-2.5 hover:bg-red-50 text-sm text-red-600 flex items-center space-x-3 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span className="font-medium">Laporkan Pengguna</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-[#F8F9FA]">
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
