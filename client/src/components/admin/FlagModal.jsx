const FlagModal = ({ 
    isOpen, 
    type, 
    target, 
    onClose, 
    onSubmit, 
    flagStates, 
    setFlagStates, 
    reason, 
    setReason 
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-fade-in relative">
        
                `<button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                    <i className="fas fa-times text-xl"></i>
                </button>

                <h3 className="text-xl font-bold mb-4 border-b pb-3 flex items-center gap-2 text-gray-800">
                    {type === 'GLOBAL' 
                        ? <><i className="fas fa-exclamation-triangle text-orange-500"></i> Matikan Fitur Global</> 
                        : <><i className="fas fa-user-cog text-blue-500"></i> Pengaturan Fitur User</>}
                    </h3>
            
                {type === 'GLOBAL' && (
                    <div className="mb-4">
                        <div className="bg-orange-50 p-3 rounded-lg border border-orange-200 mb-4 text-sm text-orange-800">
                            <i className="fas fa-info-circle mr-1"></i>
                            Anda akan mematikan fitur <strong>{target.feature_name}</strong> untuk <strong>Semua</strong> user.
                        </div>
                        <label className="form-label text-sm">Alasan (Wajib, min 20 huruf):</label>
                        <textarea 
                            className="form-control text-sm" 
                            rows="3"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="Sedang dilakukan maintenance server database..."
                        ></textarea>
                        <p className="text-xs text-right mt-1 text-gray-400">{reason.length}/20</p>
                    </div>
                )}

                {type === 'USER' && (
                    <div className="space-y-4 mb-4">
                        <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg">
                            <div className="bg-gray-200 w-10 h-10 rounded-full flex items-center justify-center text-gray-500">
                                <i className="fas fa-user"></i>
                            </div>
                            <div>
                                <div className="font-bold text-gray-800">{target.name}</div>
                                <div className="text-xs text-gray-500">{target.email}</div>
                            </div>
                        </div>
                
                        <div className="space-y-2">
                            {Object.keys(flagStates).map(key => (
                                <label key={key} className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-all ${flagStates[key] ? 'bg-white border-gray-200' : 'bg-red-50 border-red-200'}`}>
                                    <span className="capitalize font-medium flex items-center gap-2">
                                        {key.includes('auction') && <i className="fas fa-gavel text-gray-400 w-5"></i>}
                                        {key.includes('chat') && <i className="fas fa-comments text-gray-400 w-5"></i>}
                                        {key.includes('checkout') && <i className="fas fa-shopping-cart text-gray-400 w-5"></i>}
                                        {key.replace('_', ' ')}
                                    </span>
                    
                                    <div className="relative">
                                        <input 
                                            type="checkbox" 
                                            className="sr-only"
                                            checked={flagStates[key]}
                                            onChange={(e) => setFlagStates({...flagStates, [key]: e.target.checked})}
                                        />
                                        <div className={`w-10 h-5 rounded-full shadow-inner ${flagStates[key] ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                                        <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${flagStates[key] ? 'translate-x-5' : 'translate-x-0'}`}></div>
                                    </div>
                                </label>
                            ))}
                        </div>

                        {Object.values(flagStates).includes(false) && (
                            <div className="mt-4 animate-slide-down">
                                <label className="form-label text-red-600 text-sm"><i className="fas fa-pen mr-1"></i> Alasan Pembatasan (Wajib, min 10 huruf):</label>
                                <textarea 
                                    className="form-control border-red-300 focus:border-red-500 text-sm" 
                                    rows="2"
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    placeholder="Kenapa fitur user ini dimatikan?"
                                ></textarea>
                            </div>
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
                    <button onClick={onClose} className="btn bg-gray-100 text-gray-600 hover:bg-gray-200 px-4">
                        Batal
                    </button>
                    <button onClick={onSubmit} className="btn btn-primary px-6 shadow-lg shadow-green-100">
                        <i className="fas fa-save"></i> Simpan
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FlagModal;