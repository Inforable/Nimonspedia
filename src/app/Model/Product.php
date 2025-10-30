<?php

namespace Model;

use Base\Model;
use Model\OrderItem;
use PDO;

    require_once __DIR__ . '/../Base/Model.php';
    class Product extends Model
    {
        protected $table = 'products';
        protected $primaryKey = 'product_id';

        protected $fillable = [
            'product_name',
            'store_id',
            'description',
            'price',
            'stock',
            'main_image_path',
            'deleted_at'
        ];

    //product by store id
    public function getByStoreId($storeId) {
        return $this->where(['store_id' => $storeId]);
    }

    // Get products with category name for display
    public function getProductsWithCategory($storeId) {
        $sql = "
            SELECT 
                p.*,
                STRING_AGG(c.name, ', ' ORDER BY c.name) as category_names,
                STRING_AGG(c.category_id::text, ',' ORDER BY c.name) as category_ids
            FROM products p
            LEFT JOIN category_items ci ON p.product_id = ci.product_id
            LEFT JOIN categories c ON ci.category_id = c.category_id
            WHERE p.store_id = :store_id
            GROUP BY p.product_id
            ORDER BY p.created_at DESC
        ";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['store_id' => $storeId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    //products not deleted
    public function getActiveProducts() {
        return $this->where(['deleted_at' => null]);
    }        // Soft Delete Product
    public function softDelete($productId) {
        $deletedAt = date('Y-m-d H:i:s');
        return $this->update($productId, ['deleted_at' => $deletedAt]);
    }

    public function restore($productId) {
        return $this->update($productId, ['deleted_at' => null]);
    }

    public function updateStock($productId, $quantity) {
        $product = $this->find($productId);
        if (!$product) return false;
        
        $newStock = $product['stock'] + $quantity;
            if ($newStock < 0) return false;
            
            return $this->update($productId, ['stock' => $newStock]);
    }
    
    // Add product to category
    public function addToCategory($productId, $categoryId) {
        $sql = "INSERT INTO category_items (category_id, product_id) VALUES (?, ?)";
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([$categoryId, $productId]);
    }
    }