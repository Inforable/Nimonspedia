const GlobalFlags = ({ flags, onEdit }) => {
    return (
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h2 className="text-xl font-bold mb-6 text-gray-800 flex items-center gap-3">
                <i className="fas fa-globe-asia text-[#3d9970]"></i>
                Global System Control
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded border border-gray-200">
                    Effects All Users
                </span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {flags.map((flag) => (
                    <div 
                        key={flag.feature_name} 
                        className={`p-5 rounded-lg border-l-4 shadow-sm transition-all hover:shadow-md
                        ${flag.is_enabled ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'}`}
                    >
                        <div className="flex justify-between items-center mb-3">
                            <h3 className="font-bold text-gray-800 capitalize flex items-center gap-2">
                                {flag.feature_name.includes('auction') && <i className="fas fa-gavel text-gray-400"></i>}
                                {flag.feature_name.includes('chat') && <i className="fas fa-comments text-gray-400"></i>}
                                {flag.feature_name.includes('checkout') && <i className="fas fa-shopping-cart text-gray-400"></i>}
                                {flag.feature_name.replace('_', ' ')}
                            </h3>
              
                            <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full
                                ${flag.is_enabled ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                                <i className={`fas ${flag.is_enabled ? 'fa-check' : 'fa-ban'}`}></i>
                                {flag.is_enabled ? 'ON' : 'OFF'}
                            </div>
                        </div>

                        <p className="text-sm text-gray-600 mb-5 min-h-[40px] leading-relaxed">
                            {flag.is_enabled 
                                ? <span className="flex items-center gap-2"><i className="fas fa-check-circle text-green-500"></i> Sistem berjalan normal.</span>
                                : <span className="flex items-start gap-2"><i className="fas fa-exclamation-triangle text-red-500 mt-1"></i> {flag.reason}</span>
                            }         
                        </p>

                        <button 
                            onClick={() => onEdit(flag)}
                            className={`btn w-full text-sm py-2 ${flag.is_enabled ? 'btn-danger' : 'btn-primary'}`}
                        >
                            <i className={`fas ${flag.is_enabled ? 'fa-power-off' : 'fa-redo'}`}></i>
                            {flag.is_enabled ? 'Matikan Fitur' : 'Aktifkan Kembali'}
                        </button>
                    </div>
                ))}
            </div>
        </section>
    );
};

export default GlobalFlags;