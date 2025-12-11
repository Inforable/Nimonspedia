import FeatureFlagRepository from "../repository/featureFlagRepository.js";

class FeatureFlagService {
    async getGlobalFlags() {
        return await FeatureFlagRepository.getGlobalFlags();
    }

    async getUserFlags(userId) {
        return await FeatureFlagRepository.getUserFlags(userId);
    }

    async updateFlag(data) {
        // Validasi input
        if (!data.featureName) {
            throw new Error('Feature name is required');
        }

        // Alasan harus ada jika menonaktifkan fitur
        if (data.isEnabled === false && !data.reason) {
            throw new Error('Reason is required when disabling a feature');
        }

        const updatedFlag = await FeatureFlagRepository.upsertFlag({
            userId: data.userId || null,
            featureName: data.featureName,
            isEnabled: data.isEnabled,
            reason: data.reason || null
        });

        return {
            message: 'Feature flag updated successfully',
            data: updatedFlag
        };
    }
}

export default new FeatureFlagService();