import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import AuctionList from './pages/auctionList.jsx';
import AuctionDetail from './pages/auctionDetail.jsx';
import CreateAuction from './pages/createAuction.jsx';


// Placeholder
const LoginAdmin = () => <h1 className="text-2xl p-10">Halaman Login Admin</h1>;
const DashboardAdmin = () => <h1 className="text-2xl p-10">Dashboard Admin (Flags & Users)</h1>;
const ChatPage = () => <h1 className="text-2xl p-10">Halaman Chat</h1>;

function App() {
  return (
    <Router>
      <Routes>
        {/* Route Admin */}
        <Route path="/admin/login" element={<LoginAdmin />} />
        <Route path="/admin" element={<DashboardAdmin />} />

        {/* Route Fitur Lain */}
        <Route path="/auction" element={<AuctionList />} />
        <Route path="/auction/create/:productId" element={<CreateAuction />} />
        <Route path="/auction/:id" element={<AuctionDetail />} />
        <Route path="/chat" element={<ChatPage />} />
        
        {/* Default / 404 */}
        <Route path="/" element={<div className="p-10">Selamat Datang di Nimonspedia React!</div>} />
      </Routes>
    </Router>
  );
}

export default App;