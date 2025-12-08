import { createContext, useState, useEffect, useContext } from "react";
import { apiNode } from "../api/axios";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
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
                    logout();
                } else {
                    setUser(decoded);
                    apiNode.defaults.headers.common['Authorization'] = `Bearer ${token}`;
                }
            } catch (error) {
                console.error("Invalid token", error);
                logout();
            }
        }
        setLoading(false);
    }, [token]);

    // Fungsi login
    const login = async (email, password) => {
        try {
            const response = await apiNode.post('/admin/login', { email, password });

            if (response.data.success) {
                const newToken = response.data.data?.token || response.data.token;

                // Save ke storage dan state
                localStorage.setItem('admin_token', newToken);
                setToken(newToken);

                // Decode data user
                const decodedUser = jwtDecode(newToken);
                setUser(decodedUser);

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

    // Fungsi logout
    const logout = () => {
        localStorage.removeItem('admin_token');
        setToken(null);
        setUser(null);
        delete apiNode.defaults.headers.common['Authorization'];
        navigate('/admin/login');
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, logout }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
}

export default AuthContext;