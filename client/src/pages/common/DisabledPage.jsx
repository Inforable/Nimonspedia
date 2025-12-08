import { useLocation, useNavigate } from 'react-router-dom';

const DisabledPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
  
    // Ambil data yang dikirim dari FeatureGuard
    const { feature, reason, type } = location.state || { 
        feature: 'Fitur', 
        reason: 'Sedang dalam pemeliharaan sistem.', 
        type: 'GLOBAL' 
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
            <div className="bg-white max-w-lg w-full rounded-2xl shadow-xl p-8 text-center border-t-4 border-red-500">
                <div className="w-20 h-20 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                    <i className="fas fa-ban text-4xl"></i>
                </div>
        
                <h1 className="text-2xl font-bold text-gray-800 mb-2">Akses Dibatasi</h1>
                <p className="text-gray-500 font-medium uppercase tracking-widest text-xs mb-6">
                    {type === 'GLOBAL' ? 'Maintenance Mode' : 'Pembatasan Akun'}
                </p>

                <div className="bg-red-50 text-red-800 p-4 rounded-lg text-sm mb-8 border border-red-100 text-left">
                    <p className="font-bold mb-1">Alasan Penonaktifan:</p>
                    <p>"{reason}"</p>
                </div>

                <button 
                    onClick={() => navigate('/')} 
                    className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                    <i className="fas fa-arrow-left mr-2"></i> Kembali ke Beranda
                </button>
            </div>
        </div>
    );
};

export default DisabledPage;