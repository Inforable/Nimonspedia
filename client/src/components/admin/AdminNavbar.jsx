import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const AdminNavbar = () => {
  const { user, logout } = useAuth();

  return (
    // PERBAIKAN: Gunakan 'fixed top-0 w-full' agar nempel di atas tanpa celah
    // Hapus 'sticky' dan margin/padding bawaan yang aneh
    <nav className="fixed top-0 left-0 w-full z-50 bg-white shadow-sm h-[70px] px-6 flex justify-between items-center">
      
      {/* BAGIAN KIRI: Logo */}
      <Link to="/admin" className="flex items-center gap-3 no-underline">
        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 40 40" fill="none">
            <circle cx="20" cy="20" r="18" fill="#10B981"/>
            <path d="M20 10L28 15V25L20 30L12 25V15L20 10Z" fill="white"/>
            <path d="M20 10V20M12 15L20 20L28 15" stroke="#10B981" strokeWidth="1.5"/>
        </svg>
        <div className="flex flex-col">
            <span className="text-lg font-bold text-gray-800 leading-tight">
              Nimonspedia
            </span>
            <span className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
              Admin Portal
            </span>
        </div>
      </Link>

      {/* BAGIAN TENGAH: DIHAPUS (Sesuai request) */}

      {/* BAGIAN KANAN: User & Logout */}
      <div className="flex items-center gap-4">
        <span className="text-gray-600 text-sm hidden sm:block">
          Hi, <strong>{user?.name || 'Admin'}</strong>
        </span>
        
        {/* Tombol Keluar: Style Outline Merah (Clean) */}
        <button 
          onClick={logout} 
          className="px-5 py-2 rounded-lg border border-red-500 text-red-500 text-sm font-semibold hover:bg-red-50 transition-all active:scale-95"
        >
          Keluar
        </button>
      </div>
    </nav>
  );
};

export default AdminNavbar;