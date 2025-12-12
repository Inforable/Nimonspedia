import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { nodeApi, apiPhp } from '../../api/axios';
import './chat-responsive.css';

const NewChatModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStore, setSelectedStore] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchStores();
    }
  }, [isOpen, searchQuery]);

  const fetchStores = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await nodeApi.get('/chat/available-stores', {
        params: {
          search: searchQuery,
          limit: 20
        }
      });

      setStores(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Gagal memuat daftar toko. Silakan coba lagi.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChat = async () => {
    if (!selectedStore) {
      setError('Silakan pilih toko terlebih dahulu');
      return;
    }

    setCreating(true);
    setError(null);

    try {
      // Fetch user data from PHP API instead of localStorage
      console.log('[NewChatModal] Fetching user data...');
      const userResponse = await apiPhp.get('/user/me');
      console.log('[NewChatModal] User response:', userResponse.data);
      
      const user = userResponse.data.data;
      const buyerId = user.id || user.user_id;
      
      console.log('[NewChatModal] Creating chat room with:', {
        store_id: selectedStore.store_id,
        buyer_id: buyerId
      });

      const response = await nodeApi.post('/chat/rooms', {
        store_id: selectedStore.store_id,
        buyer_id: buyerId
      });

      console.log('[NewChatModal] Chat room created:', response.data);
      const room = response.data.data;

      console.log('[NewChatModal] Navigating to room:', room.room_id);
      console.log('[NewChatModal] Full room data:', room);
      
      navigate(`/chat/${room.room_id}`);
      onClose();
    } catch (err) {
      console.error('[NewChatModal] Error creating chat:', err);
      console.error('[NewChatModal] Error response:', err.response?.data);
      setError(
        err.response?.data?.message ||
        'Gagal membuat chat room. Silakan coba lagi.'
      );
    } finally {
      setCreating(false);
    }
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleClose = () => {
    setSearchQuery('');
    setSelectedStore(null);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
      <div className="chat-modal-content bg-white rounded-lg max-w-2xl w-full max-h-[85vh] sm:max-h-[80vh] flex flex-col shadow-xl">
        <div className="p-4 sm:p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="chat-title text-lg sm:text-xl md:text-2xl font-semibold text-gray-900">Mulai Chat Baru</h2>
            <button
              onClick={handleClose}
              disabled={creating}
              className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          <p className="chat-subtitle text-xs sm:text-sm text-gray-500 mt-2">
            Pilih toko yang ingin Anda hubungi untuk memulai percakapan
          </p>
        </div>

        <div className="p-3 sm:p-4 border-b border-gray-200">
          <div className="relative">
            <input
              type="text"
              placeholder="Cari nama toko..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="chat-search-input w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
              disabled={creating}
            />
            <svg
              className="chat-icon-md absolute left-2.5 sm:left-3 top-2 sm:top-2.5 h-4 w-4 sm:h-5 sm:w-5 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex items-center space-x-3 p-3 animate-pulse">
                  <div className="w-12 h-12 bg-gray-300 rounded-lg"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <svg
                className="mx-auto h-12 w-12 text-red-400 mb-3"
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
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={fetchStores}
                className="text-blue-500 hover:text-blue-600 font-medium"
              >
                Coba Lagi
              </button>
            </div>
          ) : stores.length === 0 ? (
            <div className="text-center py-8">
              <svg
                className="mx-auto h-12 w-12 text-gray-400 mb-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
              <p className="text-gray-600">
                {searchQuery ? 'Tidak ada toko yang cocok' : 'Belum ada toko tersedia'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {stores.map(store => {
                const isSelected = selectedStore?.store_id === store.store_id;
                return (
                  <button
                    key={store.store_id}
                    onClick={() => setSelectedStore(store)}
                    disabled={creating}
                    style={{ backgroundColor: isSelected ? '#f0fdf4' : '#ffffff' }}
                    className={`chat-store-item w-full p-2.5 sm:p-3 rounded-lg border-2 transition-all text-left ${
                      isSelected
                        ? 'border-green-500 shadow-md'
                        : 'border-gray-200 hover:border-green-300'
                    } ${creating ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center space-x-2 sm:space-x-3">
                      {store.logo ? (
                        <img
                          src={store.logo}
                          alt={store.store_name}
                          className={`chat-store-avatar w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-lg object-cover ${isSelected ? 'ring-2 ring-green-400' : ''}`}
                        />
                      ) : (
                        <div className={`chat-store-avatar w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-lg flex items-center justify-center text-white font-semibold text-base sm:text-lg ${
                          isSelected ? 'bg-green-600' : 'bg-green-500'
                        }`}>
                          {store.store_name?.charAt(0).toUpperCase() || 'T'}
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <h3 className={`chat-username text-sm sm:text-base font-semibold truncate ${
                          isSelected ? 'text-green-900' : 'text-gray-900'
                        }`}>
                          {store.store_name || 'Toko Tanpa Nama'}
                        </h3>
                        {store.description && (
                          <p className={`chat-subtitle text-xs sm:text-sm truncate ${
                            isSelected ? 'text-green-700' : 'text-gray-600'
                          }`}>
                            {store.description}
                          </p>
                        )}
                      </div>

                      {isSelected && (
                        <div className="flex-shrink-0">
                          <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center">
                            <svg
                              className="w-4 h-4 text-white"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={3}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          </div>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-3 sm:p-4 border-t border-gray-200">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <button
              onClick={handleClose}
              disabled={creating}
              style={{ backgroundColor: '#ffffff' }}
              className="flex-1 px-3 sm:px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium text-gray-700 transition-colors text-sm"
            >
              Batal
            </button>
            <button
              onClick={handleCreateChat}
              disabled={!selectedStore || creating}
              className="flex-1 px-3 sm:px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors text-sm"
            >
              {creating ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Membuat...
                </span>
              ) : (
                'Mulai Chat'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewChatModal;
