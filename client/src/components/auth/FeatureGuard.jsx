import { Navigate } from 'react-router-dom';
import { useFlags } from '../../context/FeatureFlagContext';

const FeatureGuard = ({ feature, children }) => {
    const { flags, loading } = useFlags();

    if (loading) return null;

    const targetFlag = flags[feature];

    // Jika flag tidak ada atau is_enabled FALSE
    if (!targetFlag || !targetFlag.is_enabled) {
        return <Navigate to="/disabled" state={{ 
            feature: feature, 
            reason: targetFlag?.reason || "Fitur ini sedang tidak tersedia.",
            type: targetFlag?.type 
        }} replace />;
    }

    return children;
};

export default FeatureGuard;