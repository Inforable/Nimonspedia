import FeatureRepository from '../repositories/featureRepository.js';

export const checkFeature = (featureName) => {
    return async (req, res, next) => {
        try {
            const userId = req.user ? req.user.user_id : null;

            const accessRule = await FeatureRepository.checkAccess(userId, featureName);

            if (!accessRule) {
                return next(); 
            }

            if (accessRule.is_enabled === false) {
                return res.status(503).json({
                    success: false,
                    message: `Akses fitur ditolak.`,
                    error_code: 'FEATURE_DISABLED',
                    reason: accessRule.reason || "Fitur dinonaktifkan oleh sistem.",
                    scope: accessRule.type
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