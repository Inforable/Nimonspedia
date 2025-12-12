<?php

namespace Service;

use Repository\FeatureFlagRepository;

class FeatureFlagService
{
    private FeatureFlagRepository $featureFlagRepo;

    public function __construct(FeatureFlagRepository $featureFlagRepo)
    {
        $this->featureFlagRepo = $featureFlagRepo;
    }

    /**
     * Check if a feature is enabled for a specific user
     * Returns true if enabled, false if disabled
     */
    public function isFeatureEnabled(string $featureName, ?int $userId = null): bool
    {
        // Check user-specific flag first (if userId provided)
        if ($userId !== null) {
            $userFlag = $this->featureFlagRepo->getUserFeatureFlag($userId, $featureName);
            if ($userFlag !== null) {
                return $userFlag['is_enabled'];
            }
        }

        // Check global flag
        $globalFlag = $this->featureFlagRepo->getGlobalFeatureFlag($featureName);
        
        // Default to enabled if no flag found
        return $globalFlag !== null ? $globalFlag['is_enabled'] : true;
    }

    /**
     * Get all feature flags for a user
     */
    public function getUserFeatureFlags(?int $userId = null): array
    {
        $features = ['auction_enabled', 'chat_enabled', 'checkout_enabled'];
        $flags = [];

        foreach ($features as $feature) {
            $flags[$feature] = $this->isFeatureEnabled($feature, $userId);
        }

        return $flags;
    }

    /**
     * Get reason for disabled feature
     */
    public function getDisabledReason(string $featureName, ?int $userId = null): ?string
    {
        // Check user-specific flag first
        if ($userId !== null) {
            $userFlag = $this->featureFlagRepo->getUserFeatureFlag($userId, $featureName);
            if ($userFlag !== null && !$userFlag['is_enabled']) {
                return $userFlag['reason'];
            }
        }

        // Check global flag
        $globalFlag = $this->featureFlagRepo->getGlobalFeatureFlag($featureName);
        
        if ($globalFlag !== null && !$globalFlag['is_enabled']) {
            return $globalFlag['reason'];
        }

        return null;
    }

    public function getUserSpecificFlag(string $featureName, int $userId): ?array
    {
        return $this->featureFlagRepo->getUserFeatureFlag($userId, $featureName);
    }
}
