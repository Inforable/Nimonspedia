import { useEffect, useState, useCallback } from 'react';
import { apiNode } from '../../api/axios';
import { toast } from 'react-toastify';
import _ from 'lodash';
import AdminNavbar from '../../components/admin/AdminNavbar';
import GlobalFlags from '../../components/admin/GlobalFlags';
import UserTable from '../../components/admin/UserTable';
import FlagModal from '../../components/admin/FlagModal';

const DashboardAdmin = () => {
    const [users, setUsers] = useState([]);
    const [globalFlags, setGlobalFlags] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
    const [modalOpen, setModalOpen] = useState(false);
    const [modalType, setModalType] = useState(null);
    const [selectedTarget, setSelectedTarget] = useState(null);
    const [formReason, setFormReason] = useState('');
    const [userFlagStates, setUserFlagStates] = useState({
    auction_enabled: true, chat_enabled: true, checkout_enabled: true
    });

    const fetchGlobalFlags = async () => {
        try {
            const res = await apiNode.get('/admin/flags');
            if (res.data.success) setGlobalFlags(res.data.data);
        } catch (err) { 
            toast.error("Gagal ambil Global Flags"); 
        }
    };

    const fetchUsers = async (search = '', role = '', page = 1) => {
        try {
            const res = await apiNode.get('/admin/users', {
                params: { 
                    search, 
                    role, 
                    page, 
                    limit: 10 
                }
            });
            if (res.data.success) {
                setUsers(res.data.data);
                setPagination({
                    page: res.data.meta.page,
                    limit: res.data.meta.limit,
                    total: res.data.meta.totalItems,
                    totalPages: res.data.meta.totalPages
                });
            }
        } catch (err) { 
            toast.error("Gagal ambil data user"); 
        }
    };

    useEffect(() => {
        Promise.all([fetchGlobalFlags(), fetchUsers()]).finally(() => setLoading(false));
    }, []);

    const debouncedSearch = useCallback(
        _.debounce((q, r) => fetchUsers(q, r, 1), 500), []
    );

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value);
        debouncedSearch(e.target.value, roleFilter);
    };

    const handleRoleChange = (e) => {
        setRoleFilter(e.target.value);
        fetchUsers(searchTerm, e.target.value, 1);
    };

    const handlePageChange = (newPage) => {
        fetchUsers(searchTerm, roleFilter, newPage);
    };

    const openGlobalModal = (flag) => {
        if (!flag.is_enabled) {
            handleSaveGlobal(flag.feature_name, true, null);
            return;
        }
        setModalType('GLOBAL'); setSelectedTarget(flag); setFormReason(''); setModalOpen(true);
    };

    const openUserModal = async (userData) => {
        setModalType('USER'); setSelectedTarget(userData); setFormReason('');
        try {
            const res = await apiNode.get(`/admin/flags?user_id=${userData.user_id}`);
            if (res.data.success) {
                const newState = { auction_enabled: true, chat_enabled: true, checkout_enabled: true };
                res.data.data.forEach(f => { if (f.is_enabled === false) newState[f.feature_name] = false; });
                setUserFlagStates(newState);
            }
            setModalOpen(true);
        } catch (err) { 
            toast.error("Gagal memuat flag user"); 
        }
    };

    const handleSaveGlobal = async (featureName, isEnabled, reason) => {
        try {
            await apiNode.post('/admin/flags', { featureName, isEnabled, reason });
            toast.success(`Update sukses!`);
            fetchGlobalFlags(); setModalOpen(false);
        } catch (err) { 
            toast.error("Gagal update global flag"); 
        }
    };

    const handleSaveUserFlags = async () => {
        const isAnyDisabled = Object.values(userFlagStates).includes(false);
        if (isAnyDisabled && formReason.length < 10) return toast.warn("Alasan wajib diisi min 10 karakter!");

        try {
            const promises = Object.keys(userFlagStates).map(key => 
                apiNode.post('/admin/flags', {
                    userId: selectedTarget.user_id, featureName: key,
                    isEnabled: userFlagStates[key], reason: userFlagStates[key] ? null : formReason
                })
            );
            await Promise.all(promises);
            toast.success("Flag user tersimpan!"); 
            setModalOpen(false);
        } catch (err) { 
            toast.error("Gagal update user flags"); 
        }
    };

    const onModalSubmit = () => {
        if (modalType === 'GLOBAL') {
            if (formReason.length < 20) return toast.warn("Alasan min 20 karakter!");
            handleSaveGlobal(selectedTarget.feature_name, false, formReason);
        } else {
            handleSaveUserFlags();
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center text-primary"><i className="fas fa-circle-notch fa-spin fa-2x"></i></div>;

    return (
        <div className="min-h-screen bg-gray-50 pb-20 pt-[80px]">
      
            <AdminNavbar />

            <div className="content-wrapper space-y-8">

                <GlobalFlags 
                    flags={globalFlags} 
                    onEdit={openGlobalModal} 
                />

                <UserTable 
                    users={users}
                    pagination={pagination}
                    searchTerm={searchTerm}
                    roleFilter={roleFilter}
                    onSearchChange={handleSearchChange}
                    onRoleChange={handleRoleChange}
                    onPageChange={handlePageChange}
                    onManageFlags={openUserModal}
                />

            </div>

            <FlagModal 
                isOpen={modalOpen}
                type={modalType}
                target={selectedTarget}
                onClose={() => setModalOpen(false)}
                onSubmit={onModalSubmit}
                flagStates={userFlagStates}
                setFlagStates={setUserFlagStates}
                reason={formReason}
                setReason={setFormReason}
            />
        </div>
    );
};

export default DashboardAdmin;