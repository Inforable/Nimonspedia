import React, { useEffect, useRef, useCallback, useState } from 'react';
import MessageBubble from './MessageBubble';

const MessageList = ({ messages, loading, hasMore, onLoadMore, messagesEndRef, currentUserId }) => {
  const containerRef = useRef(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [showLoader, setShowLoader] = useState(false);

  // Only show loader after 300ms delay to prevent flickering
  useEffect(() => {
    let timer;
    if (loading && messages.length === 0) {
      timer = setTimeout(() => {
        setShowLoader(true);
      }, 300);
    } else {
      setShowLoader(false);
    }
    return () => clearTimeout(timer);
  }, [loading, messages.length]);

  const handleScroll = useCallback(() => {
    if (!containerRef.current || isLoadingMore || !hasMore) return;

    const { scrollTop } = containerRef.current;

    if (scrollTop < 100) {
      setIsLoadingMore(true);
      onLoadMore();

      setTimeout(() => setIsLoadingMore(false), 1000);
    }
  }, [hasMore, onLoadMore, isLoadingMore]);

  useEffect(() => {
    const container = containerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);

  // Show skeleton loader only if loading takes more than 300ms
  if (loading && messages.length === 0 && showLoader) {
    return (
      <div className="h-full overflow-y-auto p-4 space-y-3">
        {/* Skeleton Messages */}
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'} animate-pulse`}>
            <div className={`max-w-xs lg:max-w-md ${i % 2 === 0 ? 'order-2' : 'order-1'}`}>
              <div
                className={`rounded-2xl px-3 py-2 ${
                  i % 2 === 0
                    ? 'bg-gradient-to-r from-gray-200 to-gray-300 rounded-tr-sm'
                    : 'bg-gradient-to-r from-gray-100 to-gray-200 rounded-tl-sm'
                }`}
              >
                <div className="h-4 bg-gray-300 rounded w-32 mb-2"></div>
                <div className="h-3 bg-gray-300 rounded w-24"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (messages.length === 0 && !loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center px-4">
          <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center">
            <svg
              className="h-10 w-10 text-gray-400"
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
          <p className="text-gray-600 font-medium mb-1">Belum ada pesan</p>
          <p className="text-sm text-gray-500">Kirim pesan pertama untuk memulai percakapan</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full overflow-y-auto p-4 space-y-4">
      {hasMore && (
        <div className="text-center py-2">
          {isLoadingMore ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-[#03AC0E] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-[#03AC0E] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-[#03AC0E] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          ) : (
            <button
              onClick={() => {
                setIsLoadingMore(true);
                onLoadMore();
                setTimeout(() => setIsLoadingMore(false), 1000);
              }}
              className="text-[#03AC0E] hover:text-[#02850B] text-sm font-semibold transition-colors duration-200"
            >
              Muat pesan sebelumnya
            </button>
          )}
        </div>
      )}

      {messages.map((message, index) => {
        const isOwnMessage = message.sender_id === currentUserId;
        const showTimestamp =
          index === 0 ||
          new Date(message.created_at).getTime() -
            new Date(messages[index - 1].created_at).getTime() >
            5 * 60 * 1000;

        return (
          <MessageBubble
            key={message.message_id}
            message={message}
            isOwnMessage={isOwnMessage}
            showTimestamp={showTimestamp}
          />
        );
      })}

      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
