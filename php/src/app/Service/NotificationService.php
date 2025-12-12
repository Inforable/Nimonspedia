<?php

namespace Service;

use Exception;

class NotificationService
{
    private string $nodeApiUrl;
    
    public function __construct()
    {
        $this->nodeApiUrl = $_ENV['NODE_API_URL'] ?? 'http://node:3000';
    }

    // Send order status notification to user
    public function notifyOrderStatus(int $userId, int $orderId, string $status, array $orderData = []): bool
    {
        try {
            $statusMessages = [
                'approved' => [
                    'title' => 'Pesanan Dikonfirmasi!',
                    'body' => 'Pesanan #' . $orderId . ' telah dikonfirmasi oleh seller. Barang akan segera dikirim.'
                ],
                'rejected' => [
                    'title' => 'Pesanan Ditolak',
                    'body' => 'Maaf, pesanan #' . $orderId . ' ditolak. ' . ($orderData['reject_reason'] ?? 'Saldo Anda telah dikembalikan.')
                ],
                'on_delivery' => [
                    'title' => 'Pesanan Dikirim!',
                    'body' => 'Pesanan #' . $orderId . ' sedang dalam perjalanan. Estimasi tiba: ' . ($orderData['delivery_time'] ?? '-')
                ],
                'received' => [
                    'title' => 'Pesanan Selesai',
                    'body' => 'Pesanan #' . $orderId . ' telah diterima. Terima kasih!'
                ]
            ];

            $message = $statusMessages[$status] ?? [
                'title' => 'Update Pesanan',
                'body' => 'Status pesanan #' . $orderId . ' telah berubah.'
            ];

            $payload = [
                'userId' => $userId,
                'notification' => [
                    'title' => $message['title'],
                    'body' => $message['body'],
                    'icon' => '/icon-192x192.png',
                    'badge' => '/badge-72x72.png',
                    'data' => [
                        'type' => 'order',
                        'orderId' => $orderId,
                        'status' => $status,
                        'url' => '/orders/' . $orderId
                    ],
                    'actions' => [
                        ['action' => 'open', 'title' => 'Lihat Pesanan']
                    ]
                ]
            ];

            return $this->sendNotification($payload);

        } catch (Exception $e) {
            error_log('[NotificationService] Error notifying order status: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Send notification to Node.js service
     * 
     * @param array $payload Notification payload
     * @return bool Success status
     */
    private function sendNotification(array $payload): bool
    {
        try {
            $url = $this->nodeApiUrl . '/notifications/send';
            
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => json_encode($payload),
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER => [
                    'Content-Type: application/json',
                    'X-Internal-Request: true'
                ],
                CURLOPT_TIMEOUT => 5
            ]);

            $response = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            if ($httpCode === 200 || $httpCode === 201) {
                error_log('[NotificationService] Notification sent successfully');
                return true;
            }

            error_log('[NotificationService] Failed to send notification. HTTP Code: ' . $httpCode);
            return false;

        } catch (Exception $e) {
            error_log('[NotificationService] HTTP Error: ' . $e->getMessage());
            return false;
        }
    }
}
