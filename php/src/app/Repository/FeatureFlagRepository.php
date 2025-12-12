<?php

namespace Repository;

use PDO;

class FeatureFlagRepository
{
    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    /**
     * Get user-specific feature flag
     */
    public function getUserFeatureFlag(int $userId, string $featureName): ?array
    {
        $stmt = $this->db->prepare("
            SELECT access_id, feature_name, is_enabled, reason
            FROM user_feature_access 
            WHERE user_id = :user_id 
            AND feature_name = :feature_name
            LIMIT 1
        ");
        
        $stmt->execute([
            ':user_id' => $userId,
            ':feature_name' => $featureName
        ]);
        
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Get global feature flag
     */
    public function getGlobalFeatureFlag(string $featureName): ?array
    {
        $stmt = $this->db->prepare("
            SELECT access_id, feature_name, is_enabled, reason
            FROM user_feature_access 
            WHERE user_id IS NULL 
            AND feature_name = :feature_name
            LIMIT 1
        ");
        
        $stmt->execute([':feature_name' => $featureName]);
        
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result ?: null;
    }

    /**
     * Get all feature flags (used by admin)
     */
    public function getAllFlags(): array
    {
        $stmt = $this->db->query("
            SELECT access_id, feature_name, is_enabled, reason, user_id, updated_at
            FROM user_feature_access 
            ORDER BY user_id NULLS FIRST, feature_name
        ");
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
