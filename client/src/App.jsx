import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { SocketProvider } from './context/SocketContext';
import { UserProvider } from './context/UserContext';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';

// Placeholder
const LoginAdmin = () => <h1 className="text-2xl p-10">Halaman Login Admin</h1>;
const DashboardAdmin = () => <h1 className="text-2xl p-10">Dashboard Admin (Flags & Users)</h1>;
const AuctionPage = () => <h1 className="text-2xl p-10">Halaman Lelang</h1>;

function App() {
  return (
    <Router>
      <UserProvider>
        <SocketProvider>
          <Routes>
            {/* Route Admin */}
            <Route path="/admin/login" element={<LoginAdmin />} />
            <Route path="/admin" element={<DashboardAdmin />} />

            {/* Route Fitur Lain */}
            <Route path="/auction" element={<AuctionPage />} />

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