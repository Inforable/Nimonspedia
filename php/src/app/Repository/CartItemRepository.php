<?php

namespace Repository;

use Base\Repository;
use Entity\CartItem;
use Repository\Interface\CartItemRepositoryInterface;
use PDO;

class CartItemRepository extends Repository implements CartItemRepositoryInterface
{
    protected string $table = 'cart_items';
    protected string $primaryKey = 'cart_item_id';
    protected string $entityClass = CartItem::class;

    // Find cart item by buyer ID and product ID
    public function findByBuyerIdAndProductId(int $buyerId, int $productId): ?object {
        return $this->first([
            'buyer_id' => $buyerId,
            'product_id' => $productId
        ]);
    }

    // Get all cart items untuk buyer dengan detail produk dan store
    public function getCartItems(int $buyerId): array {
        $sql = "SELECT 
                    ci.*,
                    p.product_name,
                    p.price,
                    p.stock,
                    p.main_image_path,
                    p.store_id,
                    s.store_name
                FROM {$this->table} ci
                JOIN products p ON ci.product_id = p.product_id
                JOIN stores s ON p.store_id = s.store_id
                WHERE ci.buyer_id = :buyer_id 
                  AND p.deleted_at IS NULL
                ORDER BY s.store_name ASC, p.product_name ASC";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['buyer_id' => $buyerId]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Clear semua cart items untuk buyer
    public function clearCart(int $buyerId): bool {
        $sql = "DELETE FROM {$this->table} WHERE buyer_id = :buyer_id";
        $stmt = $this->db->prepare($sql);
        
        return $stmt->execute(['buyer_id' => $buyerId]);
    }

    // Remove specific item dari cart
    public function removeItem(int $buyerId, int $productId): bool {
        $sql = "DELETE FROM {$this->table} 
                WHERE buyer_id = :buyer_id AND product_id = :product_id";
        $stmt = $this->db->prepare($sql);
        
        return $stmt->execute([
            'buyer_id' => $buyerId,
            'product_id' => $productId
        ]);
    }

    // Update quantity untuk cart item
    public function updateQuantity(int $buyerId, int $productId, int $quantity): bool {
        if ($quantity <= 0) {
            return $this->removeItem($buyerId, $productId);
        }
        
        $sql = "UPDATE {$this->table} 
                SET quantity = :quantity, updated_at = CURRENT_TIMESTAMP 
                WHERE buyer_id = :buyer_id AND product_id = :product_id";
        
        $stmt = $this->db->prepare($sql);
        
        return $stmt->execute([
            'quantity' => $quantity,
            'buyer_id' => $buyerId,
            'product_id' => $productId
        ]);
    }

    // Get cart summary dengan grouping by store
    public function getCartSummary(int $buyerId): array {
        $items = $this->getCartItems($buyerId);
        
        if (empty($items)) {
            return [
                'is_empty' => true,
                'stores' => [],
                'grand_total' => 0,
                'total_items' => 0,
                'total_items_quantity' => 0,
                'store_count' => 0
            ];
        }
        
        // Group by store
        $storeGroups = [];
        $grandTotal = 0;
        $totalItems = 0;
        
        foreach ($items as $item) {
            $storeId = $item['store_id'];
            
            if (!isset($storeGroups[$storeId])) {
                $storeGroups[$storeId] = [
                    'store_id' => $storeId,
                    'store_name' => $item['store_name'],
                    'items' => [],
                    'subtotal' => 0
                ];
            }
            
            $itemSubtotal = $item['price'] * $item['quantity'];
            
            $storeGroups[$storeId]['items'][] = [
                'cart_item_id' => $item['cart_item_id'],
                'product_id' => $item['product_id'],
                'product_name' => $item['product_name'],
                'price' => $item['price'],
                'quantity' => $item['quantity'],
                'stock' => $item['stock'],
                'image' => $item['main_image_path'],
                'item_subtotal' => $itemSubtotal,
                'subtotal' => $itemSubtotal
            ];
            
            $storeGroups[$storeId]['subtotal'] += $itemSubtotal;
            $grandTotal += $itemSubtotal;
            $totalItems += $item['quantity'];
        }
        
        return [
            'is_empty' => false,
            'stores' => array_values($storeGroups),
            'grand_total' => $grandTotal,
            'total_items' => $totalItems,
            'total_items_quantity' => $totalItems,
            'store_count' => count($storeGroups)
        ];
    }

    // Count total items dalam cart
    public function countCartItems(int $buyerId): int {
        $sql = "SELECT COALESCE(SUM(quantity), 0) as total
                FROM {$this->table} ci
                JOIN products p ON ci.product_id = p.product_id
                WHERE ci.buyer_id = :buyer_id AND p.deleted_at IS NULL";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['buyer_id' => $buyerId]);
        
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return (int)($result['total'] ?? 0);
    }
}
