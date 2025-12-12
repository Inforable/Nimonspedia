import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { UserProvider } from './context/UserContext';
import { AuthProvider } from './context/AdminAuthContext.jsx';
import { FeatureFlagProvider } from './context/FeatureFlagContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import AuctionList from './pages/auctionList.jsx';
import AuctionDetail from './pages/auctionDetail.jsx';
import CreateAuction from './pages/createAuction.jsx';
import LoginAdmin from './pages/admin/LoginAdmin.jsx';
import DashboardAdmin from './pages/admin/DashboardAdmin.jsx';
import DisabledPage from './pages/common/DisabledPage.jsx';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';
import FeatureGuard from './components/auth/FeatureGuard';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { setupPushNotifications, requestNotificationPermission, isNotificationSupported, isPushSupported } from './utils/pushNotificationUtils.js';
import { apiPhp, apiNode } from './api/axios.js';


function App() {
  // Request notification permission on app mount
  useEffect(() => {
    const initNotifications = async () => {
      try {
        console.log('Checking notification support...');
        
        if (!isNotificationSupported() || !isPushSupported()) {
          console.log('Push notifications not supported');
          return;
        }
        
        // Get user session first
        const userRes = await apiPhp.get('/validate-session').catch(() => ({ data: { success: false } }));
        
        console.log('User session:', userRes.data);
        
        if (userRes.data.success && userRes.data.user) {
          const userId = userRes.data.user.user_id;
          console.log('User logged in:', userId);
          
          console.log('Current notification permission:', Notification.permission);
          
          // Check if notification permission hasn't been requested yet
          if (Notification.permission === 'default') {
            console.log('Requesting notification permission...');
            const permission = await requestNotificationPermission();
            console.log('Permission result:', permission);
            
            if (permission === 'granted') {
              // Get VAPID public key
              const vapidRes = await apiNode.get('/notifications/public-key');
              const vapidPublicKey = vapidRes.data.data.publicKey;
              
              // Setup push subscription
              await setupPushNotifications(vapidPublicKey);
            }
          } else if (Notification.permission === 'granted') {
            // Already granted, just subscribe
            console.log('Permission already granted, subscribing...');
            
            // Get VAPID public key
            const vapidRes = await apiNode.get('/notifications/public-key');
            const vapidPublicKey = vapidRes.data.data.publicKey;
            
            // Setup push subscription
            await setupPushNotifications(vapidPublicKey);
          }
        } else {
          console.log('User not logged in');
        }
      } catch (error) {
        console.error('Notification setup error:', error);
      }
    };

    initNotifications();
  }, []);


  return (
    <ToastProvider>
      <ErrorBoundary>
        <Router>
          <AuthProvider>
            <FeatureFlagProvider>
              <UserProvider>
                <SocketProvider>
                  <Routes>
                    {/* Home Route */}
                    <Route path="/" element={<div className="p-10 text-center text-xl">Selamat Datang di Nimonspedia!</div>} />
                    
                    {/* Admin Routes */}
                    <Route path="/admin/login" element={<LoginAdmin />} />
                    <Route path="/admin" element={
                      <ProtectedRoute>
                        <DashboardAdmin />
                      </ProtectedRoute>
                    } />

                    {/* Disabled Feature Route */}
                    <Route path="/disabled" element={<DisabledPage />} />

                    {/* Auction Routes */}
                    <Route path="/auction" element={
                      <ProtectedRoute>
                        <FeatureGuard feature="auction">
                          <AuctionList />
                        </FeatureGuard>
                      </ProtectedRoute>
                    } />
                    <Route path="/auction/create/:productId" element={
                      <ProtectedRoute>
                        <FeatureGuard feature="auction">
                          <CreateAuction />
                        </FeatureGuard>
                      </ProtectedRoute>
                    } />
                    <Route path="/auction/:id" element={
                      <ProtectedRoute>
                        <FeatureGuard feature="auction">
                          <AuctionDetail />
                        </FeatureGuard>
                      </ProtectedRoute>
                    } />

                    {/* Chat Routes */}
                    <Route path="/chat" element={
                      <ProtectedRoute>
                        <FeatureGuard feature="chat">
                          <ChatPage />
                        </FeatureGuard>
                      </ProtectedRoute>
                    } />
                    <Route path="/chat/:roomId" element={
                      <ProtectedRoute>
                        <FeatureGuard feature="chat">
                          <ChatPage />
                        </FeatureGuard>
                      </ProtectedRoute>
                    } />

                    {/* Profile Route */}
                    <Route path="/profile" element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    } />

                    {/* 404 Route */}
                    <Route path="*" element={<div className="p-10 text-red-500">404 - Halaman Tidak Ditemukan</div>} />
                  </Routes>
                </SocketProvider>
              </UserProvider>
            </FeatureFlagProvider>
          </AuthProvider>
        </Router>
      </ErrorBoundary>
    </ToastProvider>
  );
}

export default App;