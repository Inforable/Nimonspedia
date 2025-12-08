const UserTable = ({ 
    users, 
    pagination, 
    searchTerm, 
    roleFilter,
    onSearchChange, 
    onRoleChange, 
    onPageChange, 
    onManageFlags 
}) => {
    return (
        <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <i className="fas fa-users text-[#3d9970]"></i>
                    User Management
                </h2>
        
                <div className="flex gap-2 w-full md:w-auto">
                    {/* Filter Role */}
                    <div className="relative">
                        <span className="absolute left-3 top-3 text-gray-400"><i className="fas fa-filter"></i></span>
                        <select 
                            className="form-control pl-8 cursor-pointer"
                            value={roleFilter}
                            onChange={onRoleChange}
                        >
                            <option value="">Semua Role</option>
                            <option value="BUYER">Buyer</option>
                            <option value="SELLER">Seller</option>
                        </select>
                    </div>

                    {/* Search Bar */}
                    <div className="relative w-full md:w-64">
                        <span className="absolute left-3 top-3 text-gray-400"><i className="fas fa-search"></i></span>
                        <input 
                            type="text" 
                            placeholder="Cari nama/email..." 
                            className="form-control pl-9"
                            value={searchTerm}
                            onChange={onSearchChange}
                        />
                    </div>
                </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-100">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider font-semibold">
                        <tr>
                            <th className="p-4"><i className="fas fa-user mr-2"></i> User Details</th>
                            <th className="p-4"><i className="fas fa-id-badge mr-2"></i> Role</th>
                            <th className="p-4"><i className="fas fa-wallet mr-2"></i> Balance</th>
                            <th className="p-4"><i className="fas fa-calendar-alt mr-2"></i> Joined</th>
                            <th className="p-4 text-center"><i className="fas fa-cog mr-2"></i> Action</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm divide-y divide-gray-100">
                        {users.map((u) => (
                            <tr key={u.user_id} className="hover:bg-gray-50 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-gray-800">{u.name}</div>
                                    <div className="text-gray-500 text-xs flex items-center gap-1">
                                        <i className="fas fa-envelope text-gray-300"></i> {u.email}
                                    </div>
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded text-xs font-bold border
                                        ${u.role === 'SELLER' 
                                            ? 'bg-blue-50 text-blue-700 border-blue-200' 
                                            : 'bg-yellow-50 text-yellow-700 border-yellow-200'}`}>
                                        {u.role === 'SELLER' ? <i className="fas fa-store mr-1"></i> : <i className="fas fa-shopping-bag mr-1"></i>}
                                        {u.role}
                                    </span>
                                </td>
                                <td className="p-4 font-mono text-gray-700">
                                    Rp {new Intl.NumberFormat('id-ID').format(u.balance)}
                                </td>
                                <td className="p-4 text-gray-500">
                                    {new Date(u.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </td>
                                <td className="p-4 text-center">
                                    <button 
                                        onClick={() => onManageFlags(u)}
                                        className="btn btn-primary text-xs px-3 py-1.5"
                                        title="Atur Fitur User"
                                    >
                                        <i className="fas fa-sliders-h mr-1"></i>
                                        Kelola Flags
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {users.length === 0 && (
                            <tr><td colSpan="5" className="p-10 text-center text-gray-400 italic">
                                <i className="fas fa-folder-open text-4xl mb-2 block text-gray-300"></i>
                                    Data tidak ditemukan.
                            </td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100">
                <span className="text-sm text-gray-500">
                    Page <strong>{pagination.page}</strong> of {pagination.totalPages} 
                    <span className="mx-2 text-gray-300">|</span> 
                    Total {pagination.total} users
                </span>
                <div className="flex gap-2">
                    <button 
                        disabled={pagination.page <= 1}
                        onClick={() => onPageChange(pagination.page - 1)}
                        className="btn bg-white border border-gray-300 text-gray-600 px-3 py-1 text-sm disabled:opacity-50 hover:bg-gray-50"
                    >
                        <i className="fas fa-chevron-left mr-1"></i> Prev
                    </button>
          
                    <button 
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => onPageChange(pagination.page + 1)}
                        className="btn bg-white border border-gray-300 text-gray-600 px-3 py-1 text-sm disabled:opacity-50 hover:bg-gray-50"
                    >
                        Next <i className="fas fa-chevron-right ml-1"></i>
                    </button>
                </div>
            </div>
        </section>
    );
};

export default UserTable;