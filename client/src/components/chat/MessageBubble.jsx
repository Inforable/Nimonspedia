import React from 'react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import './chat-responsive.css';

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
    <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} chat-spacing-sm px-2 sm:px-3 md:px-4`}>
      <div className={`chat-message-bubble max-w-xs sm:max-w-sm lg:max-w-md xl:max-w-lg ${isOwnMessage ? 'order-2' : 'order-1'}`}>
        {showTimestamp && (
          <div className="text-center text-xs text-gray-500 my-4 py-2">
            <span className="bg-gray-100 px-3 py-1 rounded-full">
              {formatFullTimestamp(created_at)}
            </span>
          </div>
        )}

        <div
          className={`rounded-2xl px-3 py-2 shadow-sm ${
            isOwnMessage
              ? 'bg-[#D5F7E1] text-gray-900 rounded-tr-sm'
              : 'bg-white text-gray-900 rounded-tl-sm border border-gray-100'
          }`}
        >
          {!isOwnMessage && (
            <p className="chat-username text-xs font-semibold text-[#03AC0E] mb-1">{sender_name}</p>
          )}

          {message_type === 'text' && (
            <p className="chat-message-text text-sm whitespace-pre-wrap break-words leading-relaxed">{content}</p>
          )}

          {message_type === 'image' && (() => {
            let imageUrl = content;
            let imageCaption = '';

            try {
              const parsed = JSON.parse(content);
              imageUrl = parsed.url || content;
              imageCaption = parsed.caption || '';
            } catch (e) {
              imageUrl = content;
            }

            // Validate imageUrl exists
            if (!imageUrl) {
              return null;
            }

            // Add base URL if the image URL is relative
            const fullImageUrl = imageUrl.startsWith('http')
              ? imageUrl
              : `${window.location.origin}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;

            return (
              <div>
                <img
                  src={fullImageUrl}
                  alt="Chat image"
                  className="rounded-xl max-w-full h-auto cursor-pointer hover:opacity-90 mb-2"
                  onClick={() => window.open(fullImageUrl, '_blank')}
                  onError={(e) => {
                    console.error('Failed to load image:', fullImageUrl);
                    e.target.style.display = 'none';
                  }}
                />
                {imageCaption && (
                  <p className="text-sm mt-2 whitespace-pre-wrap break-words leading-relaxed">
                    {imageCaption}
                  </p>
                )}
              </div>
            );
          })()}

          {message_type === 'item_preview' && (() => {
            // Add base URL if the product image URL is relative
            const fullProductImageUrl = product_image && product_image.startsWith('http')
              ? product_image
              : product_image
              ? `${window.location.origin}${product_image.startsWith('/') ? '' : '/'}${product_image}`
              : null;

            return (
              <div className={`border ${isOwnMessage ? 'border-[#03AC0E]' : 'border-gray-200'} rounded-xl p-3 bg-white`}>
                <div className="flex items-center space-x-3">
                  {fullProductImageUrl && (
                    <img
                      src={fullProductImageUrl}
                      alt={product_name}
                      className="w-16 h-16 object-cover rounded-lg"
                      onError={(e) => {
                        console.error('Failed to load product image:', fullProductImageUrl);
                        e.target.style.display = 'none';
                      }}
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate text-gray-900">
                      {product_name || 'Produk'}
                    </p>
                    {product_price && (
                      <p className="text-sm text-[#03AC0E] font-semibold">
                        Rp {product_price.toLocaleString('id-ID')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          <div className={`flex items-center justify-end space-x-1 mt-1 ${isOwnMessage ? 'text-gray-600' : 'text-gray-500'} chat-timestamp text-xs`}>
            <span>{formatTime(created_at)}</span>
            {isOwnMessage && (
              <span className={is_read ? 'text-[#03AC0E]' : 'text-gray-500'}>
                {is_read ? (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" />
                    <path d="M0 11l2-2 5 5L18 3l2 2L7 18z" transform="translate(4, 0)" />
                  </svg>
                ) : (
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
