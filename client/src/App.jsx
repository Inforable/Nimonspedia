import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { UserProvider } from './context/UserContext';
import AuctionList from './pages/auctionList.jsx';
import AuctionDetail from './pages/auctionDetail.jsx';
import CreateAuction from './pages/createAuction.jsx';
import { checkAndSubscribe } from './utils/push.js';
import { apiPhp } from './api/axios.js';


// Placeholder
const LoginAdmin = () => <h1 className="text-2xl p-10">Halaman Login Admin</h1>;
const DashboardAdmin = () => <h1 className="text-2xl p-10">Dashboard Admin (Flags & Users)</h1>;
const ChatPage = () => <h1 className="text-2xl p-10">Halaman Chat</h1>;
import LoginAdmin from './pages/admin/LoginAdmin.jsx';
import DashboardAdmin from './pages/admin/DashboardAdmin.jsx';
import DisabledPage from './pages/common/DisabledPage.jsx';
import { AuthProvider } from './context/AuthContext';
import { FeatureFlagProvider } from './context/FeatureFlagContext';
import FeatureGuard from './components/auth/FeatureGuard';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { SocketProvider } from './context/SocketContext';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';

// Placeholder Pages
const AuctionPage = () => <h1 className="text-2xl p-10 font-bold text-blue-600">Halaman Lelang</h1>;

function App() {
  // Request notification permission on app mount
  useEffect(() => {
    const initNotifications = async () => {
      try {
        console.log('🔔 Checking notification support...');
        
        // Get user session first
        const userRes = await apiPhp.get('/api/validate-session').catch(() => ({ data: { success: false } }));
        
        console.log('User session:', userRes.data);
        
        if (userRes.data.success && userRes.data.user) {
          const userId = userRes.data.user.user_id;
          console.log('User logged in:', userId);
          
          console.log('Current notification permission:', Notification.permission);
          
          // Check if notification permission hasn't been requested yet
          if (Notification.permission === 'default') {
            console.log('Requesting notification permission...');
            // Request permission
            const permission = await Notification.requestPermission();
            console.log('Permission result:', permission);
            
            if (permission === 'granted') {
              await checkAndSubscribe(userId);
            }
          } else if (Notification.permission === 'granted') {
            // Already granted, just subscribe
            console.log('Permission already granted, subscribing...');
            await checkAndSubscribe(userId);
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

              {/* Auction Route */}
                <Route path="/auction" element={
                <ProtectedRoute>
                  <FeatureGuard feature="auction">
                    <AuctionPage />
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
        </FeatureFlagProvider>
      </AuthProvider>
        {/* Route Fitur Lain */}
        <Route path="/auction" element={<AuctionList />} />
        <Route path="/auction/create/:productId" element={<CreateAuction />} />
        <Route path="/auction/:id" element={<AuctionDetail />} />
        <Route path="/chat" element={<ChatPage />} />
        
        {/* Default / 404 */}
        <Route path="/" element={<div className="p-10">Selamat Datang di Nimonspedia React!</div>} />
      </Routes>
            {/* Chat Routes */}
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/chat/:roomId" element={<ChatPage />} />

            {/* Profile Routes */}
            <Route path="/profile" element={<ProfilePage />} />

            {/* Default / 404 */}
            <Route path="/" element={<div className="p-10">Selamat Datang di Nimonspedia React!</div>} />
          </Routes>
        </SocketProvider>
      </UserProvider>
    </Router>
  );
}

export default App;