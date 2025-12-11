import FeatureFlagService from "../service/featureFlagService.js";
import FeatureFlagRepository from "../repository/featureFlagRepository.js";
import { sanitizeData } from "../util/sanitizer.js";

export const getFlags = async (req, res) => {
    try {
        const { user_id } = sanitizeData(req.query);

        let data;
        if (user_id) {
            data = await FeatureFlagService.getUserFlags(user_id);
        } else {
            data = await FeatureFlagService.getGlobalFlags();
        }

        return res.status(200).json({
            success: true,
            data: data
        });
    } catch (error) {
        console.error("Get Flags Error:", error);
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        });
    }
}

export const updateFlag = async (req, res) => {
    try {
        // Sanitize Input
        const cleanBody = sanitizeData(req.body);

        const result = await FeatureFlagService.updateFlag(cleanBody);

        return res.status(200).json({
            success: true,
            message: 'Feature flag updated successfully',
            data: result.data
        });

    } catch (error) {
        if (error.message === 'Reason is required when disabling a feature' || 
            error.message === 'Feature name is required') {
            return res.status(400).json({ 
                success: false, 
                message: error.message 
            });
        }
        
        console.error("Update Flag Error:", error);
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        });
    }
};

export const getMyFlags = async (req, res) => {
    try {
        const userId = req.user ? req.user.id : null;

        const auction = await FeatureFlagRepository.checkAccess(userId, 'auction_enabled');
        const chat = await FeatureFlagRepository.checkAccess(userId, 'chat_enabled');
        const checkout = await FeatureFlagRepository.checkAccess(userId, 'checkout_enabled');

        const formatFlag = (data, defaultName) => {
            // Default: Jika tidak ada rule, fitur dianggap ENABLED (True)
            if (!data) {
                return { 
                    feature_name: defaultName, 
                    is_enabled: true,
                    reason: null,
                    type: 'GLOBAL'
                };
            }

            return {
                feature_name: defaultName,
                is_enabled: data.isEnabled,
                reason: data.reason,
                type: data.type
            };
        };

        return res.status(200).json({
            success: true,
            data: {
                auction: formatFlag(auction, 'auction_enabled'),
                chat: formatFlag(chat, 'chat_enabled'),
                checkout: formatFlag(checkout, 'checkout_enabled')
            }
        });

    } catch (error) {
        console.error("Get My Flags Error:", error);
        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil status fitur'
        });
    }
}