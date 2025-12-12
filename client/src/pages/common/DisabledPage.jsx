import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useFlags } from '../../context/FeatureFlagContext';

const DisabledPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { flags } = useFlags();
  
    // Get feature from URL query param or location state
    const featureParam = searchParams.get('feature') || location.state?.feature;
    
    // Get flag info from context if feature is provided
    let feature = 'Fitur';
    let reason = 'Sedang dalam pemeliharaan sistem.';
    let type = 'GLOBAL';
    
    if (featureParam && flags[featureParam]) {
        const flag = flags[featureParam];
        
        // Map feature names to display names
        const featureNames = {
            'auction_enabled': 'Lelang',
            'chat_enabled': 'Chat',
            'checkout_enabled': 'Checkout & Keranjang'
        };
        
        feature = featureNames[featureParam] || featureParam;
        reason = flag.reason || 'Fitur ini sedang tidak tersedia.';
        type = flag.type || 'GLOBAL';
    } else if (location.state) {
        // Fallback to location state
        feature = location.state.feature || feature;
        reason = location.state.reason || reason;
        type = location.state.type || type;
    }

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

                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-4">
                    <p className="font-semibold text-blue-800">Fitur: {feature}</p>
                </div>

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