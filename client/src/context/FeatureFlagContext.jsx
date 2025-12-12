import { createContext, useContext, useState, useEffect } from 'react';
import { apiNode } from '../api/axios';

const FeatureFlagContext = createContext();

export const FeatureFlagProvider = ({ children }) => {
    // Default state: Semua nyala dulu biar gak nge-flicker
    const [flags, setFlags] = useState({
        auction: { is_enabled: true, reason: '' },
        chat: { is_enabled: true, reason: '' },
        checkout: { is_enabled: true, reason: '' }
    });
    const [loading, setLoading] = useState(true);

    const fetchFlags = async () => {
        try {
            const res = await apiNode.get('/flags/me');
            if (res.data.success) {
                setFlags(res.data.data);
                console.log("Feature Flags Loaded:", res.data.data);
                console.table(res.data.data);
            }
        } catch (err) {
            console.error("Failed to load flags:", err.response?.status, err.response?.data?.message || err.message);
            console.error("Full error:", err);
            // If 401 (not logged in), keep defaults (all enabled)
            // This allows guest users to browse without feature restrictions
        } finally {
            setLoading(false);
        }
    };

    // Fetch flags on mount
    useEffect(() => {
        fetchFlags();
    }, []);

    return (
        <FeatureFlagContext.Provider value={{ flags, loading, refreshFlags: fetchFlags }}>
            {children}
        </FeatureFlagContext.Provider>
    );
};

export const useFlags = () => useContext(FeatureFlagContext);