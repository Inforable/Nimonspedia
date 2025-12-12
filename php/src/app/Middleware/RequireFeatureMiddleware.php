<?php

namespace Middleware;

use Service\FeatureFlagService;
use Service\AuthService;
use Exception;

/**
 * Middleware to check if a feature is enabled before allowing access
 * Follows same pattern as AuthMiddleware with handle methods
 */
class RequireFeatureMiddleware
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
     * Check if request is AJAX/API
     */
    private function isAjaxRequest(): bool
    {
        $isXhrHeader = !empty($_SERVER['HTTP_X_REQUESTED_WITH']) &&
                       strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest';

        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        $isJsonContent = strpos($contentType, 'application/json') !== false;

        $requestUri = $_SERVER['REQUEST_URI'] ?? '';
        $isApiPath = strpos($requestUri, '/api/') !== false;

        return $isXhrHeader || $isJsonContent || $isApiPath;
    }

    /**
     * Return JSON error response
     */
    private function jsonError(string $message, int $code = 403): void
    {
        http_response_code($code);
        header('Content-Type: application/json');
        echo json_encode([
            'success' => false,
            'message' => $message
        ]);
        exit();
    }

    /**
     * Get current user ID
     */
    private function getCurrentUserId(): ?int
    {
        if ($this->authService->isLoggedIn()) {
            $currentUser = $this->authService->getCurrentUser();
            return $currentUser['user_id'] ?? null;
        }
        return null;
    }

    /**
     * Check if feature is enabled
     */
    private function checkFeature(string $featureName): bool
    {
        try {
            $userId = $this->getCurrentUserId();
            $isEnabled = $this->featureFlagService->isFeatureEnabled($featureName, $userId);
            
            // Debug logging
            error_log("RequireFeatureMiddleware - Feature: {$featureName}, UserID: {$userId}, Enabled: " . ($isEnabled ? 'true' : 'false'));
            
            return $isEnabled;
        } catch (Exception $e) {
            error_log('RequireFeatureMiddleware error: ' . $e->getMessage());
            // Fail open - allow access on error
            return true;
        }
    }

    /**
     * Handle feature check and call next if enabled
     */
    private function handleFeature(string $featureName, string $displayName, callable $next)
    {
        if (!$this->checkFeature($featureName)) {
            $message = "Fitur {$displayName} sedang tidak tersedia.";
            
            if ($this->isAjaxRequest()) {
                $this->jsonError($message, 403);
            }

            // For web requests, set flash message and redirect to home
            $this->authService->setFlashMessage('error', $message);
            header("Location: /");
            exit();
        }

        return $next();
    }

    /**
     * Require auction feature to be enabled
     */
    public function handleAuction(callable $next)
    {
        return $this->handleFeature('auction_enabled', 'Lelang', $next);
    }

    /**
     * Require chat feature to be enabled
     */
    public function handleChat(callable $next)
    {
        return $this->handleFeature('chat_enabled', 'Chat', $next);
    }

    /**
     * Require checkout feature to be enabled
     */
    public function handleCheckout(callable $next)
    {
        return $this->handleFeature('checkout_enabled', 'Checkout', $next);
    }
}
