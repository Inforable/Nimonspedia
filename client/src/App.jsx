import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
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
  return (
    <Router>
      <AuthProvider>
        <FeatureFlagProvider>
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
    </Router>
  );
}

export default App;