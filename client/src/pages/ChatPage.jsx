import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ChatRoomList from '../components/chat/ChatRoomList';
import ChatRoom from '../components/chat/ChatRoom';
import DisabledFeaturePage from '../components/DisabledFeaturePage';
import { useChat } from '../hooks/useChat';
import { useSocket } from '../hooks/useSocket';
import { useFeatureFlag } from '../hooks/useFeatureFlag';
import { nodeApi } from '../api/axios';
import '../components/chat/chat-responsive.css';

const ChatPage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { isConnected } = useSocket();
  const { rooms, loading, error } = useChat();
  const { isEnabled: chatEnabled, loading: featureLoading, reason } = useFeatureFlag('chat');

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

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

  useEffect(() => {
    const fetchRoomData = async () => {
      if (roomId) {
        // First, try to find room in existing rooms list
        const room = rooms.find(r => r.room_id === parseInt(roomId));

        if (room) {
          setSelectedRoom(room);
        } else {
          // If not found, fetch from API (for newly created rooms)
          try {
            console.log('[ChatPage] Room not found in list, fetching from API:', roomId);
            const response = await nodeApi.get(`/chat/rooms/${roomId}`);
            if (response.data.success) {
              setSelectedRoom(response.data.data);
            }
          } catch (error) {
            console.error('[ChatPage] Failed to fetch room data:', error);
            setSelectedRoom(null);
          }
        }

        if (isMobile) {
          setIsSidebarOpen(false);
        }
      } else {
        setSelectedRoom(null);
      }
    };

    fetchRoomData();
  }, [roomId, rooms, isMobile]);

  const handleRoomSelect = (room) => {
    navigate(`/chat/${room.room_id}`);
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const handleBack = () => {
    if (isMobile) {
      navigate('/chat');
      setIsSidebarOpen(true);
    }
  };

  if (featureLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-[#03AC0E] mb-4"></div>
          <p className="text-gray-600 font-medium">Memuat...</p>
        </div>
      </div>
    );
  }

  if (!chatEnabled) {
    return <DisabledFeaturePage featureName="Chat" reason={reason} />;
  }

  return (
    <div className="chat-container chat-page-container flex h-screen bg-[#F8F9FA]">
      <div
        className={`${
          isSidebarOpen ? 'block' : 'hidden'
        } md:block w-full md:w-80 lg:w-96 bg-white border-r border-gray-200 flex flex-col shadow-sm chat-transition`}
      >
        <ChatRoomList
          rooms={rooms}
          selectedRoom={selectedRoom}
          onSelectRoom={handleRoomSelect}
          loading={loading}
          error={error}
          isConnected={isConnected}
        />
      </div>

      <div
        className={`${
          isSidebarOpen && isMobile ? 'hidden' : 'block'
        } flex-1 flex flex-col chat-transition`}
      >
        {selectedRoom ? (
          <ChatRoom
            room={selectedRoom}
            onBack={handleBack}
            showBackButton={isMobile}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-[#F8F9FA]">
            <div className="text-center px-4 animate-fade-in">
              <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-[#E8F7EA] to-[#D5F7E1] rounded-full flex items-center justify-center shadow-lg">
                <svg
                  className="h-16 w-16 text-[#03AC0E]"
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
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Selamat Datang di Chat
              </h2>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Pilih percakapan dari sidebar atau mulai chat baru untuk berkomunikasi.
              </p>
              {isMobile && (
                <button
                  onClick={toggleSidebar}
                  className="bg-[#03AC0E] hover:bg-[#02850B] text-white px-6 py-2.5 rounded-lg font-semibold transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105"
                >
                  Lihat Daftar Chat
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {isMobile && !isSidebarOpen && (
        <button
          onClick={toggleSidebar}
          className="chat-floating-button fixed bottom-5 right-5 sm:bottom-6 sm:right-6 bg-[#03AC0E] hover:bg-[#02850B] text-white p-3 sm:p-4 rounded-full shadow-xl z-40 transition-all duration-200 hover:scale-110 active:scale-95"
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
