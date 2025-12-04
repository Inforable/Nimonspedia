import FeatureFlagRepository from "../repository/featureFlagRepository.js";

export const getFlags = async (req, res) => {
    try {
        const { user_id } = req.query;

        let data;
        if (user_id) {
            data = await FeatureFlagRepository.getUserFlags(user_id);
        } else {
            data = await FeatureFlagRepository.getGlobalFlags();
        }

        return res.status(200).json({
            success: true,
            data: data
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        });
    }
}

export const updateFlag = async (req, res) => {
    try {
        const result = await FeatureFlagRepository.upsertFlag(req.body);

        return res.status(200).json({
            success: true,
            message: 'Feature flag updated successfully',
            data: result
        });
    } catch (error) {
        if (error.message === 'Reason is required when disabling a feature') {
            return res.status(400).json({ 
                success: false, 
                message: 'Alasan wajib diisi saat menonaktifkan fitur.' 
            });
        }
        console.error(error);
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        });
    }
};