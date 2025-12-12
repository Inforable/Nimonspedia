<?php

namespace Repository;

use Base\Repository;
use PDO;

class NotificationPreferenceRepository extends Repository
{
    protected string $table = 'push_preferences';
    protected string $primaryKey = 'user_id';
    protected string $entityClass = \stdClass::class;

    /**
     * Get notification preferences for a user
     * @param int $userId
     * @return array
     */
    public function getUserPreferences(int $userId): array
    {
        $sql = "SELECT chat_enabled, auction_enabled, order_enabled 
                FROM {$this->table} 
                WHERE user_id = :user_id";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['user_id' => $userId]);
        
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // Return defaults if no preferences found
        if (!$result) {
            return [
                'chat' => true,
                'auction' => true,
                'order' => true
            ];
        }
        
        return [
            'chat' => (bool) $result['chat_enabled'],
            'auction' => (bool) $result['auction_enabled'],
            'order' => (bool) $result['order_enabled']
        ];
    }

    /**
     * Set or update notification preferences for a user
     * @param int $userId
     * @param array $preferences ['chat' => bool, 'auction' => bool, 'order' => bool]
     * @return bool
     */
    public function setUserPreferences(int $userId, array $preferences): bool
    {
        $sql = "INSERT INTO {$this->table} (user_id, chat_enabled, auction_enabled, order_enabled)
                VALUES (:user_id, :chat_enabled, :auction_enabled, :order_enabled)
                ON CONFLICT (user_id) 
                DO UPDATE SET 
                    chat_enabled = :chat_enabled,
                    auction_enabled = :auction_enabled,
                    order_enabled = :order_enabled,
                    updated_at = CURRENT_TIMESTAMP";
        
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([
            'user_id' => $userId,
            'chat_enabled' => $preferences['chat'] ?? true,
            'auction_enabled' => $preferences['auction'] ?? true,
            'order_enabled' => $preferences['order'] ?? true
        ]);
    }
}
