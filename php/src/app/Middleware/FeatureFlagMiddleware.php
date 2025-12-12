<?php

namespace Middleware;

use Service\FeatureFlagService;
use Service\AuthService;
use Exception;

/**
 * Middleware to inject feature flags into views
 * Adds $featureFlags array to all rendered views automatically
 */
class FeatureFlagMiddleware
{
    private FeatureFlagService $featureFlagService;
    private AuthService $authService;

    public function __construct(
        FeatureFlagService $featureFlagService,
        AuthService $authService
    ) {
        $this->featureFlagService = $featureFlagService;
        $this->authService = $authService;
    }

    /**
     * Get feature flags for current user and inject into view data
     * 
     * @return array Feature flags array ready for view
     */
    public function getFeatureFlagsForView(): array
    {
        try {
            $userId = null;
            
            // Get current user ID if logged in
            if ($this->authService->isLoggedIn()) {
                $currentUser = $this->authService->getCurrentUser();
                $userId = $currentUser['user_id'] ?? null;
            }

            // Get feature flags from service
            return $this->featureFlagService->getUserFeatureFlags($userId);

        } catch (Exception $e) {
            error_log('FeatureFlagMiddleware: Error getting flags - ' . $e->getMessage());
            
            // Return safe defaults on error
            return [
                'auction_enabled' => true,
                'chat_enabled' => true,
                'checkout_enabled' => true
            ];
        }
    }

    /**
     * Check if a specific feature is enabled for current user
     * 
     * @param string $featureName Name of the feature to check
     * @return bool True if enabled, false otherwise
     */
    public function isFeatureEnabled(string $featureName): bool
    {
        $flags = $this->getFeatureFlagsForView();
        return $flags[$featureName] ?? true;
    }
}
