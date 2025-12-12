import React, { useState, useEffect } from 'react';
import { nodeApi } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { usePushNotification } from '../../hooks/usePushNotification';

const NotificationPreferences = () => {
  const {
    isSupported,
    permission,
    isSubscribed,
    loading: pushLoading,
    error: pushError,
    subscribe,
    unsubscribe,
    requestPermission,
    sendTestNotification
  } = usePushNotification();
  
  const { success: showSuccess, error: showError } = useToast();

  const [preferences, setPreferences] = useState({
    chat_enabled: true,
    auction_enabled: true,
    order_enabled: true
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  /**
   * Fetch user's notification preferences
   */
  useEffect(() => {
    const fetchPreferences = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await nodeApi.get('/push/preferences');
        const prefs = response.data.data;

        setPreferences({
          chat_enabled: prefs.chat_enabled,
          auction_enabled: prefs.auction_enabled,
          order_enabled: prefs.order_enabled
        });
      } catch (err) {
        console.error('Error fetching preferences:', err);
        const errorMsg = 'Gagal memuat preferensi notifikasi';
        setError(errorMsg);
        showError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    if (isSubscribed) {
      fetchPreferences();
    }
  }, [isSubscribed]);

  /**
   * Handle preference change
   */
  const handlePreferenceChange = (key, value) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

  /**
   * Save preferences to server
   */
  const savePreferences = async () => {
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      await nodeApi.put('/push/preferences', preferences);

      setSuccess(true);
      showSuccess('Preferensi notifikasi berhasil disimpan');
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('Error saving preferences:', err);
      const errorMsg = 'Gagal menyimpan preferensi';
      setError(errorMsg);
      showError(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  /**
   * Handle enable/disable push notifications
   */
  const handleTogglePushNotifications = async () => {
    if (isSubscribed) {
      await unsubscribe();
    } else {
      if (permission === 'default') {
        await requestPermission();
      } else if (permission === 'granted') {
        await subscribe();
      } else {
        alert('Notifikasi diblokir. Silakan aktifkan di pengaturan browser Anda.');
      }
    }
  };

  /**
   * Handle test notification
   */
  const handleTestNotification = async () => {
    await sendTestNotification(
      'Test Notifikasi',
      'Ini adalah notifikasi percobaan dari Nimonspedia'
    );
  };

  if (!isSupported) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold mb-4">Pengaturan Notifikasi</h2>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">
            ⚠️ Browser Anda tidak mendukung push notification.
            Silakan gunakan browser modern seperti Chrome, Firefox, atau Edge.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-bold mb-4">Pengaturan Notifikasi</h2>

      {/* Enable/Disable Push Notifications */}
      <div className="mb-6 pb-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="font-semibold text-gray-900">Push Notification</h3>
            <p className="text-sm text-gray-600">
              {isSubscribed
                ? 'Notifikasi aktif - Anda akan menerima notifikasi real-time'
                : 'Notifikasi nonaktif - Aktifkan untuk menerima notifikasi'}
            </p>
          </div>

          <button
            onClick={handleTogglePushNotifications}
            disabled={pushLoading}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isSubscribed ? 'bg-blue-600' : 'bg-gray-200'
            } ${pushLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isSubscribed ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {pushError && (
          <div className="mt-2 bg-red-50 border border-red-200 rounded p-2 text-sm text-red-600">
            {pushError}
          </div>
        )}

        {permission === 'denied' && (
          <div className="mt-2 bg-red-50 border border-red-200 rounded p-2 text-sm text-red-600">
            Notifikasi diblokir. Silakan aktifkan di pengaturan browser Anda.
          </div>
        )}
      </div>

      {/* Notification Preferences (only show if subscribed) */}
      {isSubscribed && (
        <>
          <div className="space-y-4 mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">Jenis Notifikasi</h3>

            {loading ? (
              <div className="text-center py-4">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            ) : (
              <>
                {/* Chat Notifications */}
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <svg
                        className="w-5 h-5 text-blue-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Notifikasi Chat</p>
                      <p className="text-sm text-gray-500">Pesan baru dari toko atau pembeli</p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.chat_enabled}
                      onChange={(e) => handlePreferenceChange('chat_enabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Auction Notifications */}
                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <svg
                        className="w-5 h-5 text-green-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Notifikasi Lelang</p>
                      <p className="text-sm text-gray-500">Update bid, pemenang, dan pengingat</p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.auction_enabled}
                      onChange={(e) => handlePreferenceChange('auction_enabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Order Notifications */}
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <svg
                        className="w-5 h-5 text-purple-600"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Notifikasi Pesanan</p>
                      <p className="text-sm text-gray-500">Status pesanan dan pengiriman</p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.order_enabled}
                      onChange={(e) => handlePreferenceChange('order_enabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-3">
            <button
              onClick={savePreferences}
              disabled={saving}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Menyimpan...' : 'Simpan Preferensi'}
            </button>

            <button
              onClick={handleTestNotification}
              disabled={pushLoading}
              className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Kirim Test Notifikasi
            </button>
          </div>

          {/* Feedback Messages */}
          {error && (
            <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-600">
              Preferensi berhasil disimpan
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default NotificationPreferences;
