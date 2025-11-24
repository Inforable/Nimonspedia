<?php

namespace Repository;

use Base\Repository;
use Entity\OrderItem;
use Repository\Interface\OrderItemRepositoryInterface;
use PDO;

class OrderItemRepository extends Repository implements OrderItemRepositoryInterface
{
    protected string $table = 'order_items';
    protected string $primaryKey = 'order_item_id';
    protected string $entityClass = OrderItem::class;

    // Find order items by order ID
    public function findByOrderId(int $orderId): array {
        return $this->where(['order_id' => $orderId]);
    }

    // Create multiple order items sekaligus (bulk insert)
    public function createBulk(array $items): bool {
        if (empty($items)) {
            return true;
        }

        try {
            $this->beginTransaction();
            
            $sql = "INSERT INTO {$this->table} 
                    (order_id, product_id, product_name, product_price, quantity, subtotal) 
                    VALUES (:order_id, :product_id, :product_name, :product_price, :quantity, :subtotal)";
            
            $stmt = $this->db->prepare($sql);
            
            foreach ($items as $item) {
                // Support both array and OrderItem entity
                if ($item instanceof OrderItem) {
                    $data = $item->getAllAttributes();
                } else {
                    $data = $item;
                }
                
                $stmt->execute([
                    'order_id' => $data['order_id'],
                    'product_id' => $data['product_id'],
                    'product_name' => $data['product_name'],
                    'product_price' => $data['product_price'],
                    'quantity' => $data['quantity'],
                    'subtotal' => $data['subtotal']
                ]);
            }
            
            $this->commit();
            return true;
            
        } catch (\Exception $e) {
            $this->rollback();
            error_log('Error createBulk OrderItems: ' . $e->getMessage());
            return false;
        }
    }

    // Get order items dengan product details
    public function getOrderItemsWithProducts(int $orderId): array {
        $sql = "SELECT oi.*, p.main_image_path as product_image
                FROM {$this->table} oi
                LEFT JOIN products p ON oi.product_id = p.product_id
                WHERE oi.order_id = :order_id
                ORDER BY oi.order_item_id ASC";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['order_id' => $orderId]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
