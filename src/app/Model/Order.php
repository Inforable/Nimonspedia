<?php

namespace Model;

use Base\Model;
use Model\OrderItem;
use PDO;

    class Order extends Model
    {
        protected $table = 'orders';
        protected $primaryKey = 'order_id';

        protected $fillable = [
        'buyer_id',
        'store_id',
        'total_price',
        'shipping_address',
        'status',
        'reject_reason',
        'confirmed_at',
        'delivery_time',
        'received_at'
        ];

    // Get Orders by User ID
    public function getByUserId($userId) {
        return $this->where(['buyer_id' => $userId]);
    }

    // Get Orders by Store ID
    public function getByStoreId($storeId) {
        return $this->where(['store_id' => $storeId]);
    }

    // Get Orders by Store ID with Buyer Info 
    public function getByStoreIdWithBuyerInfo($storeId, $status = null, $search = null, $limit = 20, $offset = 0) {
        $sql = "
            SELECT 
                o.*,
                u.name as buyer_name,
                u.email as buyer_email
            FROM {$this->table} o
            LEFT JOIN users u ON o.buyer_id = u.user_id
            WHERE o.store_id = :store_id
        ";
        
        $params = ['store_id' => $storeId];
        
        if ($status) {
            $sql .= " AND o.status = :status";
            $params['status'] = $status;
        }
        
        if ($search) {
            $sql .= " AND (CAST(o.order_id AS TEXT) LIKE :search OR u.name ILIKE :search)";
            $params['search'] = "%{$search}%";
        }
        
        $sql .= " ORDER BY o.created_at DESC LIMIT :limit OFFSET :offset";
        
        $stmt = $this->db->prepare($sql);
        foreach ($params as $key => $value) {
            $stmt->bindValue(":{$key}", $value);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Count orders by store and status (for pagination)
    public function countByStoreId($storeId, $status = null, $search = null) {
        $sql = "
            SELECT COUNT(*) as total
            FROM {$this->table} o
            LEFT JOIN users u ON o.buyer_id = u.user_id
            WHERE o.store_id = :store_id
        ";
        
        $params = ['store_id' => $storeId];
        
        if ($status) {
            $sql .= " AND o.status = :status";
            $params['status'] = $status;
        }
        
        if ($search) {
            $sql .= " AND (CAST(o.order_id AS TEXT) LIKE :search OR u.name ILIKE :search)";
            $params['search'] = "%{$search}%";
        }
        
        $stmt = $this->db->prepare($sql);
        foreach ($params as $key => $value) {
            $stmt->bindValue(":{$key}", $value);
        }
        $stmt->execute();
        
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result['total'] ?? 0;
    }


    public function createOrderWithItems($buyerId, $storeId, $items, $totalPrice, $deliveryAddress) {
        try {
            // Create order
            $orderData = $this->create([
                'buyer_id' => $buyerId,
                'store_id' => $storeId,
                'total_price' => $totalPrice,
                'status' => 'waiting_approval',
                'shipping_address' => $deliveryAddress, // Fixed: shipping_address not delivery_address
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s')
            ]);

            // Extract order_id from returned array
            $orderId = $orderData['order_id'];

            foreach ($items as $item) {
                $orderItemModel = new OrderItem($this->db); // Fixed: Pass $this->db to constructor
                $orderItemModel->create([
                    'order_id' => $orderId,
                    'product_id' => $item['product_id'],
                    'quantity' => $item['quantity'],
                    'price_at_order' => $item['price'],
                    'subtotal' => $item['quantity'] * $item['price']
                ]);
            }

            return $orderId;

        } catch (\Exception $e) {
            throw new \Exception('Failed to create order: ' . $e->getMessage());
        }
    }

    // Get Order Detail with Buyer and Items
    public function getOrderDetailForSeller($orderId, $storeId) {
        $sql = "
            SELECT 
                o.*,
                u.name as buyer_name,
                u.email as buyer_email
            FROM {$this->table} o
            LEFT JOIN users u ON o.buyer_id = u.user_id
            WHERE o.order_id = :order_id AND o.store_id = :store_id
        ";
        
        $stmt = $this->db->prepare($sql);
        $stmt->bindValue(':order_id', $orderId, PDO::PARAM_INT);
        $stmt->bindValue(':store_id', $storeId, PDO::PARAM_INT);
        $stmt->execute();
        
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    // Approve Order
    public function approveOrder($orderId) {
        $order = $this->find($orderId);
        if (!$order || $order['status'] !== 'waiting_approval') {
            return false;
        }
        
        return $this->update($orderId, [
            'status' => 'approved',
            'confirmed_at' => date('Y-m-d H:i:s')
        ]);
    }

    // Reject Order with Reason
    public function rejectOrder($orderId, $reason) {
        $order = $this->find($orderId);
        if (!$order || $order['status'] !== 'waiting_approval') {
            return false;
        }
        
        return $this->update($orderId, [
            'status' => 'rejected',
            'reject_reason' => $reason,
            'confirmed_at' => date('Y-m-d H:i:s')
        ]);
    }

    // Set Delivery Time
    public function setDeliveryTime($orderId, $deliveryDays) {
        $order = $this->find($orderId);
        if (!$order || $order['status'] !== 'approved') {
            return false;
        }
        
        $deliveryTime = date('Y-m-d H:i:s', strtotime("+{$deliveryDays} days"));
        
        return $this->update($orderId, [
            'status' => 'on_delivery',
            'delivery_time' => $deliveryTime
        ]);
    }

    // Update Order Status with Validation
    public function updateStatus($orderId, $newStatus) {
        $order = $this->find($orderId);
        if (!$order) return false;

        if (!OrderStatus::isValid($newStatus)) {
            return false;
        }

        if (!OrderStatus::canTransition($order['status'], $newStatus)) {
            return false;
        }

        return $this->update($orderId, ['status' => $newStatus]);
    }

    public function getByBuyerIdWithDetails($buyerId, $status = null) {
        $sql = "
            SELECT 
                o.order_id,
                o.total_price,
                o.status,
                o.created_at,
                o.shipping_address,
                o.confirmed_at,
                o.delivery_time,
                o.received_at,
                o.reject_reason,
                
                -- Store info
                s.store_id,
                s.store_name,
                s.store_logo_path,
                
                -- Aggregated product info (JSON array)
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'order_item_id', oi.order_item_id,
                            'product_id', p.product_id,
                            'product_name', p.product_name,
                            'main_image_path', p.main_image_path,
                            'quantity', oi.quantity,
                            'price_at_order', oi.price_at_order,
                            'subtotal', oi.subtotal
                        )
                        ORDER BY oi.order_item_id
                    ) FILTER (WHERE oi.order_item_id IS NOT NULL),
                    '[]'::json
                ) as items,
                
                -- Item count
                COUNT(oi.order_item_id) as item_count
                
            FROM {$this->table} o
            JOIN stores s ON o.store_id = s.store_id
            LEFT JOIN order_items oi ON o.order_id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.product_id
            WHERE o.buyer_id = :buyer_id
        ";

        if ($status) {
            $sql .= " AND o.status = :status";
        }

        $sql .= "
            GROUP BY 
                o.order_id, 
                s.store_id, 
                s.store_name, 
                s.store_logo_path
            ORDER BY o.created_at DESC
        ";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue(':buyer_id', $buyerId, PDO::PARAM_INT);
        
        if ($status) {
            $stmt->bindValue(':status', $status, PDO::PARAM_STR);
        }
        
        $stmt->execute();
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Decode JSON items
        foreach ($results as &$order) {
            $order['items'] = json_decode($order['items'], true);
        }

        return $results;
    }


}