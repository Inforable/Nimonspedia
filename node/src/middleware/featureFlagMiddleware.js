import FeatureFlagRepository from '../repository/featureFlagRepository.js';

export const checkFeature = (featureName) => {
    return async (req, res, next) => {
        try {
            const userId = req.user ? req.user.id : null;

            const accessRule = await FeatureFlagRepository.checkAccess(userId, featureName);

            if (!accessRule) {
                return next(); 
            }

            // Cek Status
            if (accessRule.isEnabled === false) {
                return res.status(503).json({
                    success: false,
                    message: `Akses fitur ditolak.`,
                    error_code: 'FEATURE_DISABLED',
                    reason: accessRule.reason || "Fitur dinonaktifkan oleh sistem.",
                    scope: accessRule.type // 'GLOBAL' atau 'USER_SPECIFIC'
                });
            }
            
            next();
        } catch (error) {
            console.error(`Feature Flag Error [${featureName}]:`, error);
            res.status(500).json({ 
                success: false, 
                message: "Gagal memverifikasi status fitur." 
            });
        }
    };
};