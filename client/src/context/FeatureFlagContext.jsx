import { createContext, useContext, useState, useEffect } from 'react';
import { apiNode } from '../api/axios';
import { useAuth } from './AdminAuthContext';

const FeatureFlagContext = createContext();

export const FeatureFlagProvider = ({ children }) => {
    const { user } = useAuth();
  
    // Default state: Semua nyala dulu biar gak nge-flicker
    const [flags, setFlags] = useState({
        auction: { is_enabled: true, reason: '' },
        chat: { is_enabled: true, reason: '' },
        checkout: { is_enabled: true, reason: '' }
    });
    const [loading, setLoading] = useState(true);

    const fetchFlags = async () => {
        // Hanya fetch kalau user sudah login (punya token)
        if (!user) {
            setLoading(false);
            return;
        }

        try {
            const res = await apiNode.get('/flags/me');
            if (res.data.success) {
                setFlags(res.data.data);
                console.log("Feature Flags Loaded:", res.data.data); // Debugging
            }
        } catch (err) {
            console.error("Gagal load flags:", err);
        } finally {
            setLoading(false);
        }
    };

    // Fetch ulang setiap kali user login/berubah
    useEffect(() => {
        fetchFlags();
    }, [user]);

    return (
        <FeatureFlagContext.Provider value={{ flags, loading, refreshFlags: fetchFlags }}>
            {children}
        </FeatureFlagContext.Provider>
    );
};

export const useFlags = () => useContext(FeatureFlagContext);