import React, { useState, useRef } from 'react';
import './chat-responsive.css';

const MessageInput = ({ onSendText, onSendImage, onTyping, onStopTyping, disabled, placeholder }) => {
  const [message, setMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const handleChange = (e) => {
    setMessage(e.target.value);

    if (onTyping && e.target.value.trim()) {
      onTyping();
    } else if (onStopTyping && !e.target.value.trim()) {
      onStopTyping();
    }

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  };

  const handleSend = async () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage && !selectedImage) {
      return;
    }

    try {
      if (selectedImage) {
        await onSendImage(selectedImage, trimmedMessage || '');
        clearImageSelection();
      } else if (trimmedMessage) {
        await onSendText(trimmedMessage);
      }

      setMessage('');
      if (onStopTyping) {
        onStopTyping();
      }

      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];

    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Hanya file gambar yang diperbolehkan');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert('Ukuran file maksimal 5MB');
        return;
      }

      setSelectedImage(file);

      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImageSelection = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="chat-input-container bg-white border-t border-gray-200 px-4 py-3">
      {imagePreview && (
        <div className="mb-2.5 relative inline-block">
          <img
            src={imagePreview}
            alt="Preview"
            className="max-h-28 rounded-lg border border-gray-200 shadow-sm"
          />
          <button
            onClick={clearImageSelection}
            className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center shadow transition-colors"
            type="button"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="flex items-center gap-3">
        {/* Attachment Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
          className="flex-shrink-0 p-2 hover:opacity-70 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          title="Lampirkan gambar"
          type="button"
        >
          <svg
            className="w-8 h-8"
            fill="none"
            viewBox="0 0 24 24"
            stroke="#6B7280"
            strokeWidth="2.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
            />
          </svg>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageSelect}
          className="hidden"
        />

        {/* Message Input */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleChange}
            onKeyPress={handleKeyPress}
            placeholder={placeholder || 'Ketik pesan...'}
            disabled={disabled}
            rows={1}
            className="w-full px-4 py-3 border-2 border-[#03AC0E] rounded-full focus:outline-none focus:border-[#03AC0E] resize-none max-h-32 disabled:bg-gray-50 disabled:cursor-not-allowed text-base leading-5 placeholder:text-gray-500 bg-white transition-colors"
            style={{ minHeight: '48px', maxHeight: '120px' }}
          />
        </div>

        {/* Send Button */}
        <button
          onClick={handleSend}
          disabled={disabled || (!message.trim() && !selectedImage)}
          className="flex-shrink-0 px-6 py-3 flex items-center justify-center gap-2 bg-[#03AC0E] text-white rounded-full hover:bg-[#02850B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-semibold text-base"
          title="Kirim pesan"
          type="button"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
          <span>Kirim</span>
        </button>
      </div>
    </div>
  );
};

export default MessageInput;
