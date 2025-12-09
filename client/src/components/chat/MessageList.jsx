import React, { useEffect, useRef, useCallback } from 'react';
import MessageBubble from './MessageBubble';

const MessageList = ({ messages, loading, hasMore, onLoadMore, messagesEndRef, currentUserId }) => {
  const containerRef = useRef(null);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);

  // Handle scroll for infinite loading (load older messages)
  const handleScroll = useCallback(() => {
    if (!containerRef.current || isLoadingMore || !hasMore) return;

    const { scrollTop } = containerRef.current;

    // If scrolled to top, load more messages
    if (scrollTop < 100) {
      setIsLoadingMore(true);
      onLoadMore();

      // Reset loading state after a delay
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

  if (loading && messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-500">Memuat pesan...</p>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center px-4">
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
          <p className="text-gray-600">Belum ada pesan</p>
          <p className="text-sm text-gray-500 mt-1">Kirim pesan pertama untuk memulai percakapan</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full overflow-y-auto p-4 space-y-4">
      {/* Load More Indicator */}
      {hasMore && (
        <div className="text-center py-2">
          {isLoadingMore ? (
            <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          ) : (
            <button
              onClick={() => {
                setIsLoadingMore(true);
                onLoadMore();
                setTimeout(() => setIsLoadingMore(false), 1000);
              }}
              className="text-blue-500 hover:text-blue-600 text-sm font-medium"
            >
              Muat pesan sebelumnya
            </button>
          )}
        </div>
      )}

      {/* Messages */}
      {messages.map((message, index) => {
        const isOwnMessage = message.sender_id === currentUserId;
        const showTimestamp =
          index === 0 ||
          new Date(message.created_at).getTime() -
            new Date(messages[index - 1].created_at).getTime() >
            5 * 60 * 1000; // 5 minutes

        return (
          <MessageBubble
            key={message.message_id}
            message={message}
            isOwnMessage={isOwnMessage}
            showTimestamp={showTimestamp}
          />
        );
      })}

      {/* Scroll anchor */}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
