<?php

namespace Model;

use Base\Model;
use PDO;

class CartItem extends Model
{
    protected $table = 'cart_items';
    protected $primaryKey = 'cart_item_id';
    
    protected $fillable = [
        'buyer_id',
        'product_id',
        'quantity',
        'created_at',
        'updated_at'
    ];

    // Get Cart Items by Buyer ID
    public function getByBuyerId($buyerId) {
        return $this->where(['buyer_id' => $buyerId]);
    }

    public function getSameProduct($buyerId, $productId) {
        return $this->where(['buyer_id' => $buyerId, 'product_id' => $productId]);
    }

    public function getTotalPrice($buyerId) {
        $sql = "
            SELECT SUM(p.price * ci.quantity) as total_price
            FROM {$this->table} ci
            JOIN products p ON ci.product_id = p.product_id
            WHERE ci.buyer_id = :buyer_id
        ";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue(':buyer_id', $buyerId, PDO::PARAM_INT);
        $stmt->execute();

        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result['total_price'] ?? 0;
    }

       public function cartGroupBySeller($buyerId) {
        $sql = "
            SELECT 
                s.store_id, 
                s.store_name,
                s.store_logo_path,
                ci.cart_item_id,
                ci.product_id,
                ci.quantity,
                p.product_name, 
                p.price, 
                p.main_image_path,
                p.stock,
                (p.price * ci.quantity) as item_subtotal
            FROM {$this->table} ci
            JOIN products p ON ci.product_id = p.product_id
            JOIN stores s ON p.store_id = s.store_id
            WHERE ci.buyer_id = :buyer_id
            ORDER BY s.store_id, ci.created_at
        ";

        $stmt = $this->db->prepare($sql);
        $stmt->bindValue(':buyer_id', $buyerId, PDO::PARAM_INT);
        $stmt->execute();

        $sorted = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $grouped = [];

        foreach ($sorted as $item) {
            $storeId = $item['store_id'];
            if (!isset($grouped[$storeId])) {
                $grouped[$storeId] = [
                    'store_id' => $item['store_id'],
                    'store_name' => $item['store_name'],
                    'store_logo_path' => $item['store_logo_path'] ?? null,
                    'subtotal' => 0,
                    'items' => []
                ];
            }
            
            // Add item to store
            $grouped[$storeId]['items'][] = [
                'cart_item_id' => $item['cart_item_id'],
                'product_id' => $item['product_id'],
                'product_name' => $item['product_name'],
                'price' => $item['price'],
                'quantity' => $item['quantity'],
                'main_image_path' => $item['main_image_path'],
                'stock' => $item['stock'],
                'item_subtotal' => $item['item_subtotal']
            ];
            
            $grouped[$storeId]['subtotal'] += $item['item_subtotal'];
        }

        return $grouped;
    }

    public function getCartSummary($buyerId) {
        $groupedCart = $this->cartGroupBySeller($buyerId);
        $totalPrice = $this->getTotalPrice($buyerId);
        
        return [
            'stores' => $groupedCart,
            'store_count' => count($groupedCart),
            'total_items' => array_sum(array_map(fn($store) => count($store['items']), $groupedCart)),
            'total_price' => $totalPrice
        ];
    }
}
