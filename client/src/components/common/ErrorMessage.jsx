import React from 'react';

const ErrorMessage = ({ 
  message = 'Terjadi kesalahan', 
  retry = null, 
  fullScreen = false,
  details = null 
}) => {
  const content = (
    <div className="flex flex-col items-center justify-center space-y-4 p-8">
      <div className="rounded-full bg-red-100 p-3">
        <svg
          className="h-8 w-8 text-red-600"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
      
      <div className="text-center space-y-2">
        <h3 className="text-lg font-medium text-gray-900">Oops!</h3>
        <p className="text-sm text-gray-600 max-w-md">{message}</p>
        {details && (
          <p className="text-xs text-gray-400 mt-2 font-mono">{details}</p>
        )}
      </div>

      {retry && (
        <button
          onClick={retry}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
        >
          <svg
            className="mr-2 h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Coba Lagi
        </button>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        {content}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-red-200">
      {content}
    </div>
  );
};

export default ErrorMessage;
