import { createContext, useState, useEffect, useContext } from "react";
import { apiNode } from "../api/axios";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";

const AdminAuthContext = createContext();

export const AdminAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('admin_token') || null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    // Cek token
    useEffect(() => {
        if (token) {
            try {
                const decoded = jwtDecode(token);

                // Cek apakah token sudah expired
                if (decoded.exp * 1000 < Date.now()) {
                    localStorage.removeItem('admin_token');
                    setToken(null);
                    setUser(null);
                    delete apiNode.defaults.headers.common['Authorization'];
                    navigate('/admin/login', { replace: true });
                } else {
                    setUser(decoded);
                    apiNode.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                }
            } catch (error) {
                console.error("Invalid token or decoding error", error);
                // Jika token ada tapi decoding gagal, hapus token
                localStorage.removeItem('admin_token');
                setToken(null);
                setUser(null);
                delete apiNode.defaults.headers.common['Authorization'];
                navigate('/admin/login', { replace: true });
            }
        }
        setLoading(false);
    }, [token, navigate]); 

    // Fungsi login Admin
    const login = async (email, password) => {
        try {
            const response = await apiNode.post('/admin/login', { email, password });

            if (response.data.success) {
                const newToken = response.data.data?.token || response.data.token;

                localStorage.setItem('admin_token', newToken);
                setToken(newToken);
                
                const decodedUser = jwtDecode(newToken);
                setUser(decodedUser);
                
                // Set header default di Axios
                apiNode.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

                return { success: true };
            }
        } catch (error) {
            console.error("Login failed", error);
            return {
                success: false,
                message: error.response?.data?.message || 'Login gagal, periksa email/password.'
            };
        }
    };

    // Fungsi logout Admin
    const logout = () => {
        localStorage.removeItem('admin_token');
        setToken(null);
        setUser(null);
        // Hapus header Authorization saat logout
        delete apiNode.defaults.headers.common['Authorization']; 
        navigate('/admin/login', { replace: true });
    };

    return (
        <AdminAuthContext.Provider value={{ 
            user, 
            token, 
            loading, 
            login, 
            logout, 
            isAuthenticated: !!user && user.role === 'ADMIN',
            isAdmin: user?.role === 'ADMIN', 
        }}>
            {/* Hanya render children setelah pengecekan awal selesai */}
            {!loading && children}
        </AdminAuthContext.Provider>
    );
};

export const useAdminAuth = () => {
    return useContext(AdminAuthContext);
}

export default AdminAuthContext;