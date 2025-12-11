// node/src/model/featureAccess.js

class FeatureAccess {
    constructor(data) {
        this.accessId = data.access_id;
        this.userId = data.user_id;
        this.featureName = data.feature_name; // 'chat_enabled', etc.
        this.isEnabled = data.is_enabled;
        this.reason = data.reason || ''; // Alasan kenapa dimatikan
        this.updatedAt = new Date(data.updated_at);
    }

    toJSON() {
        return {
            accessId: this.accessId,
            userId: this.userId,
            feature: this.featureName,
            isEnabled: this.isEnabled,
            reason: this.reason,
            updatedAt: this.updatedAt
        };
    }
}

export default FeatureAccess;