import React from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

const MessageBubble = ({ message, isOwnMessage, showTimestamp }) => {
  const { message_type, content, sender_name, created_at, is_read, product_name, product_image, product_price } = message;

  const formatTime = (timestamp) => {
    try {
      return format(new Date(timestamp), 'HH:mm', { locale: id });
    } catch (e) {
      return '';
    }
  };

  const formatFullTimestamp = (timestamp) => {
    try {
      return format(new Date(timestamp), 'dd MMM yyyy, HH:mm', { locale: id });
    } catch (e) {
      return '';
    }
  };

  return (
    <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-xs lg:max-w-md xl:max-w-lg ${isOwnMessage ? 'order-2' : 'order-1'}`}>
        {/* Timestamp (shown above message if needed) */}
        {showTimestamp && (
          <div className="text-center text-xs text-gray-500 mb-2">
            {formatFullTimestamp(created_at)}
          </div>
        )}

        {/* Message Bubble */}
        <div
          className={`rounded-lg px-4 py-2 ${
            isOwnMessage
              ? 'bg-blue-500 text-white rounded-br-none'
              : 'bg-gray-200 text-gray-900 rounded-bl-none'
          }`}
        >
          {/* Sender name (for received messages) */}
          {!isOwnMessage && (
            <p className="text-xs font-semibold text-gray-700 mb-1">{sender_name}</p>
          )}

          {/* Message Content */}
          {message_type === 'text' && (
            <p className="text-sm whitespace-pre-wrap break-words">{content}</p>
          )}

          {message_type === 'image' && (() => {
            // Parse image content (can be JSON or plain URL for backward compatibility)
            let imageUrl = content;
            let imageCaption = '';

            try {
              const parsed = JSON.parse(content);
              imageUrl = parsed.url || content;
              imageCaption = parsed.caption || '';
            } catch (e) {
              // If not JSON, treat as plain URL (backward compatibility)
              imageUrl = content;
            }

            return (
              <div>
                <img
                  src={imageUrl}
                  alt="Chat image"
                  className="rounded-lg max-w-full h-auto cursor-pointer hover:opacity-90 mb-2"
                  onClick={() => window.open(imageUrl, '_blank')}
                />
                {imageCaption && (
                  <p className="text-sm mt-2 whitespace-pre-wrap break-words">
                    {imageCaption}
                  </p>
                )}
              </div>
            );
          })()}

          {message_type === 'item_preview' && (
            <div className={`border ${isOwnMessage ? 'border-blue-400' : 'border-gray-300'} rounded-lg p-3 bg-opacity-20`}>
              <div className="flex items-center space-x-3">
                {product_image && (
                  <img
                    src={product_image}
                    alt={product_name}
                    className="w-16 h-16 object-cover rounded"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className={`font-semibold text-sm truncate ${isOwnMessage ? 'text-white' : 'text-gray-900'}`}>
                    {product_name || 'Produk'}
                  </p>
                  {product_price && (
                    <p className={`text-sm ${isOwnMessage ? 'text-blue-100' : 'text-gray-600'}`}>
                      Rp {product_price.toLocaleString('id-ID')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Time and Status */}
          <div className={`flex items-center justify-end space-x-1 mt-1 ${isOwnMessage ? 'text-blue-100' : 'text-gray-500'} text-xs`}>
            <span>{formatTime(created_at)}</span>
            {isOwnMessage && (
              <span>
                {is_read ? (
                  // Read - double check
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                    <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" transform="translate(4, 0)" />
                  </svg>
                ) : (
                  // Sent - single check
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                  </svg>
                )}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
