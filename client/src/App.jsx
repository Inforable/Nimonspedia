import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LoginAdmin from './pages/admin/LoginAdmin.jsx';
import DashboardAdmin from './pages/admin/DashboardAdmin.jsx';
import DisabledPage from './pages/common/DisabledPage.jsx';
import { AuthProvider } from './context/AuthContext';
import { FeatureFlagProvider } from './context/FeatureFlagContext';
import FeatureGuard from './components/auth/FeatureGuard';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Placeholder Pages (Simulasi Fitur Teman Anda)
const AuctionPage = () => <h1 className="text-2xl p-10 font-bold text-blue-600">Halaman Lelang</h1>;
const ChatPage = () => <h1 className="text-2xl p-10 font-bold text-green-600">Halaman Chat</h1>;

function App() {
  return (
    <Router>
      <AuthProvider>
        <FeatureFlagProvider>
          
          <Routes>
            <Route path="/" element={<div className="p-10 text-center text-xl">Selamat Datang di Nimonspedia!</div>} />
            <Route path="/admin/login" element={<LoginAdmin />} />
            <Route path="/disabled" element={<DisabledPage />} />
            <Route path="/admin" element={
              <ProtectedRoute>
                <DashboardAdmin />
              </ProtectedRoute>
            } />

            <Route path="/auction" element={
              <ProtectedRoute>
                <FeatureGuard feature="auction">
                  <AuctionPage />
                </FeatureGuard>
              </ProtectedRoute>
            } />

            <Route path="/chat" element={
              <ProtectedRoute>
                <FeatureGuard feature="chat">
                  <ChatPage />
                </FeatureGuard>
              </ProtectedRoute>
            } />

            <Route path="*" element={<div className="p-10 text-red-500">404 - Halaman Tidak Ditemukan</div>} />
            
          </Routes>
        </FeatureFlagProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;