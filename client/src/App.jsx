import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LoginAdmin from './pages/admin/LoginAdmin.jsx'; 
import { AuthProvider } from './context/AuthContext';

// Placeholder Pages
const DashboardAdmin = () => <div className="p-10 text-2xl">Dashboard Admin (Flags & Users)</div>;
const AuctionPage = () => <h1 className="text-2xl p-10">Halaman Lelang</h1>;
const ChatPage = () => <h1 className="text-2xl p-10">Halaman Chat</h1>;

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Route Admin */}
          <Route path="/admin/login" element={<LoginAdmin />} />
          <Route path="/admin" element={<DashboardAdmin />} />

          {/* Route Fitur Lain */}
          <Route path="/auction" element={<AuctionPage />} />
          <Route path="/chat" element={<ChatPage />} />
          
          {/* Default / 404 */}
          <Route path="/" element={<div className="p-10">Selamat Datang di Nimonspedia React!</div>} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;