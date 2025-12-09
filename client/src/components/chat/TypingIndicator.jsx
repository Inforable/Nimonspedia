import React from 'react';

const TypingIndicator = ({ users }) => {
  if (!users || users.length === 0) {
    return null;
  }

  const getTypingText = () => {
    if (users.length === 1) {
      return `${users[0].user_name} sedang mengetik...`;
    } else if (users.length === 2) {
      return `${users[0].user_name} dan ${users[1].user_name} sedang mengetik...`;
    } else {
      return `${users[0].user_name} dan ${users.length - 1} orang lainnya sedang mengetik...`;
    }
  };

  return (
    <div className="flex items-center space-x-2 text-sm text-gray-600">
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
      </div>
      <span className="italic">{getTypingText()}</span>
    </div>
  );
};

export default TypingIndicator;
