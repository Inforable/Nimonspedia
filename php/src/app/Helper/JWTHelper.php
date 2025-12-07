<?php

namespace Helper;

class JWTHelper
{
    private static function base64UrlEncode($data) {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function base64UrlDecode($data) {
        return base64_decode(strtr($data, '-_', '+/'));
    }

    /**
     * Generate JWT token
     * @param array $payload Data to encode in token
     * @param string $secret Secret key
     * @return string JWT token
     */
    public static function generateToken($payload, $secret) {
        // Header
        $header = json_encode([
            'typ' => 'JWT',
            'alg' => 'HS256'
        ]);

        // Encode Header
        $base64UrlHeader = self::base64UrlEncode($header);

        // Encode Payload
        $base64UrlPayload = self::base64UrlEncode(json_encode($payload));

        // Create Signature
        $signature = hash_hmac(
            'sha256',
            $base64UrlHeader . "." . $base64UrlPayload,
            $secret,
            true
        );

        $base64UrlSignature = self::base64UrlEncode($signature);

        // Create JWT
        return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    }

    /**
     * Verify and decode JWT token
     * @param string $token JWT token
     * @param string $secret Secret key
     * @return array|null Decoded payload or null if invalid
     */
    public static function verifyToken($token, $secret) {
        // Split token
        $tokenParts = explode('.', $token);
        if (count($tokenParts) !== 3) {
            return null;
        }

        list($base64UrlHeader, $base64UrlPayload, $base64UrlSignature) = $tokenParts;

        // Verify signature
        $signature = hash_hmac(
            'sha256',
            $base64UrlHeader . "." . $base64UrlPayload,
            $secret,
            true
        );

        $expectedSignature = self::base64UrlEncode($signature);

        if ($base64UrlSignature !== $expectedSignature) {
            return null;
        }

        // Decode payload
        $payload = json_decode(self::base64UrlDecode($base64UrlPayload), true);

        // Check expiration
        if (isset($payload['exp']) && $payload['exp'] < time()) {
            return null;
        }

        return $payload;
    }
}
