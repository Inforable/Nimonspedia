<?php

namespace Core;

use PDO;
use SessionHandlerInterface;

class DatabaseSessionHandler implements SessionHandlerInterface
{
    private $pdo;
    private $tableName = 'sessions';

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function open($savePath, $sessionName): bool
    {
        return true;
    }

    public function close(): bool
    {
        return true;
    }

    public function read($id): string|false
    {
        try {
            $stmt = $this->pdo->prepare("
                SELECT session_data
                FROM {$this->tableName}
                WHERE session_id = :id AND expires > NOW()
            ");

            $stmt->execute(['id' => $id]);
            $result = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($result && isset($result['session_data'])) {
                return $result['session_data'];
            }

            return '';
        } catch (\Exception $e) {
            error_log('Session read error: ' . $e->getMessage());
            return '';
        }
    }

    public function write($id, $data): bool
    {
        try {
            // Get user_id from session data if exists
            $userId = $this->extractUserIdFromSessionData($data);

            // Get IP and User Agent
            $ipAddress = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
            $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';

            // Session expires in 24 hours
            $expires = date('Y-m-d H:i:s', time() + 86400);

            // Try to update first
            $stmt = $this->pdo->prepare("
                UPDATE {$this->tableName}
                SET session_data = :data,
                    user_id = :user_id,
                    ip_address = :ip,
                    user_agent = :ua,
                    expires = :expires
                WHERE session_id = :id
            ");

            $updated = $stmt->execute([
                'id' => $id,
                'data' => $data,
                'user_id' => $userId,
                'ip' => substr($ipAddress, 0, 45),
                'ua' => $userAgent,
                'expires' => $expires
            ]);

            // If no rows were updated, insert new
            if ($stmt->rowCount() === 0) {
                $stmt = $this->pdo->prepare("
                    INSERT INTO {$this->tableName}
                    (session_id, user_id, session_data, ip_address, user_agent, expires)
                    VALUES (:id, :user_id, :data, :ip, :ua, :expires)
                    ON CONFLICT (session_id) DO UPDATE
                    SET session_data = :data,
                        user_id = :user_id,
                        ip_address = :ip,
                        user_agent = :ua,
                        expires = :expires
                ");

                $stmt->execute([
                    'id' => $id,
                    'user_id' => $userId,
                    'data' => $data,
                    'ip' => substr($ipAddress, 0, 45),
                    'ua' => $userAgent,
                    'expires' => $expires
                ]);
            }

            return true;
        } catch (\Exception $e) {
            error_log('Session write error: ' . $e->getMessage());
            return false;
        }
    }

    public function destroy($id): bool
    {
        try {
            $stmt = $this->pdo->prepare("
                DELETE FROM {$this->tableName} WHERE session_id = :id
            ");

            $stmt->execute(['id' => $id]);
            return true;
        } catch (\Exception $e) {
            error_log('Session destroy error: ' . $e->getMessage());
            return false;
        }
    }

    public function gc($maxlifetime): int|false
    {
        try {
            $stmt = $this->pdo->prepare("
                DELETE FROM {$this->tableName} WHERE expires < NOW()
            ");

            $stmt->execute();
            return $stmt->rowCount();
        } catch (\Exception $e) {
            error_log('Session GC error: ' . $e->getMessage());
            return 0;
        }
    }

    /**
     * Extract user_id from PHP serialized session data
     */
    private function extractUserIdFromSessionData($data)
    {
        // Parse PHP session data format: key|serialized_value;
        if (preg_match('/user_id\|i:(\d+);/', $data, $matches)) {
            return (int)$matches[1];
        }

        return null;
    }
}
