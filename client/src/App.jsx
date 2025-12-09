import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import AuctionList from './pages/auctionList.jsx';
import AuctionDetail from './pages/auctionDetail.jsx';
import CreateAuction from './pages/createAuction.jsx';
import { checkAndSubscribe } from './utils/push.js';
import { apiPhp } from './api/axios.js';


// Placeholder
const LoginAdmin = () => <h1 className="text-2xl p-10">Halaman Login Admin</h1>;
const DashboardAdmin = () => <h1 className="text-2xl p-10">Dashboard Admin (Flags & Users)</h1>;
const ChatPage = () => <h1 className="text-2xl p-10">Halaman Chat</h1>;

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