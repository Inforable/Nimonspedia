import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ChatRoomList from '../components/chat/ChatRoomList';
import ChatRoom from '../components/chat/ChatRoom';
import DisabledFeaturePage from '../components/DisabledFeaturePage';
import { useChat } from '../hooks/useChat';
import { useSocket } from '../hooks/useSocket';
import { useFeatureFlag } from '../hooks/useFeatureFlag';

const ChatPage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { isConnected } = useSocket();
  const { rooms, loading, error } = useChat();
  const { isEnabled: chatEnabled, loading: featureLoading, reason } = useFeatureFlag('chat');

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile screen
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 768 && roomId) {
        setIsSidebarOpen(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, [roomId]);

  // Set selected room from URL
  useEffect(() => {
    if (roomId) {
      const room = rooms.find(r => r.room_id === parseInt(roomId));
      setSelectedRoom(room || null);

      // Close sidebar on mobile when room is selected
      if (isMobile) {
        setIsSidebarOpen(false);
      }
    } else {
      setSelectedRoom(null);
    }
  }, [roomId, rooms, isMobile]);

  // Handle room selection
  const handleRoomSelect = (room) => {
    navigate(`/chat/${room.room_id}`);
  };

  // Toggle sidebar (mobile)
  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Back to list (mobile)
  const handleBack = () => {
    if (isMobile) {
      navigate('/chat');
      setIsSidebarOpen(true);
    }
  };

  // Show loading while checking feature flag
  if (featureLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-gray-600">Memuat...</p>
        </div>
      </div>
    );
  }

  // Show disabled page if feature is not enabled
  if (!chatEnabled) {
    return <DisabledFeaturePage featureName="Chat" reason={reason} />;
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Connection Status Indicator */}
      {!isConnected && (
        <div className="absolute top-0 left-0 right-0 bg-yellow-500 text-white text-center py-2 z-50">
          <span className="text-sm">⚠️ Connecting to chat server...</span>
        </div>
      )}

      {/* Sidebar - Chat Room List */}
      <div
        className={`${
          isSidebarOpen ? 'block' : 'hidden'
        } md:block w-full md:w-80 lg:w-96 bg-white border-r border-gray-200 flex flex-col ${
          isConnected ? 'mt-0' : 'mt-10'
        }`}
      >
        <ChatRoomList
          rooms={rooms}
          selectedRoom={selectedRoom}
          onSelectRoom={handleRoomSelect}
          loading={loading}
          error={error}
        />
      </div>

      {/* Main Panel - Chat Room */}
      <div
        className={`${
          isSidebarOpen && isMobile ? 'hidden' : 'block'
        } flex-1 flex flex-col ${isConnected ? 'mt-0' : 'mt-10'}`}
      >
        {selectedRoom ? (
          <ChatRoom
            room={selectedRoom}
            onBack={handleBack}
            showBackButton={isMobile}
          />
        ) : (
          // Empty state
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center px-4">
              <svg
                className="mx-auto h-24 w-24 text-gray-400 mb-4"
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
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Selamat Datang di Chat
              </h2>
              <p className="text-gray-600 mb-6">
                Pilih percakapan dari sidebar atau mulai chat baru untuk memulai.
              </p>
              {isMobile && (
                <button
                  onClick={toggleSidebar}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg"
                >
                  Lihat Daftar Chat
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile: Floating button to toggle sidebar */}
      {isMobile && !isSidebarOpen && (
        <button
          onClick={toggleSidebar}
          className="fixed bottom-6 right-6 bg-blue-500 hover:bg-blue-600 text-white p-4 rounded-full shadow-lg z-40"
        >
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
            />
          </svg>
        </button>
      )}
    </div>
  );
};

export default ChatPage;
