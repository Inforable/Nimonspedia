<?php

namespace Repository;

use Base\Repository;
use Entity\Store;
use Repository\Interface\StoreRepositoryInterface;
use PDO;

class StoreRepository extends Repository implements StoreRepositoryInterface
{
    protected string $table = 'stores';
    protected string $primaryKey = 'store_id';
    protected string $entityClass = Store::class;

    // Find store by user ID
    public function findByUserId(int $userId): ?object {
        return $this->first(['user_id' => $userId]);
    }

    // Search stores by keyword
    public function searchStores(string $keyword): array {
        $sql = "SELECT * FROM {$this->table} 
                WHERE LOWER(store_name) LIKE LOWER(:keyword) 
                   OR LOWER(store_description) LIKE LOWER(:keyword)
                ORDER BY store_name ASC";
        
        return $this->query($sql, ['keyword' => '%' . $keyword . '%']);
    }

    // Get store dengan jumlah products
    public function getStoreWithProductCount(int $storeId): ?array {
        $sql = "SELECT s.*, 
                       COUNT(p.product_id) as product_count
                FROM {$this->table} s
                LEFT JOIN products p ON s.store_id = p.store_id AND p.deleted_at IS NULL
                WHERE s.store_id = :store_id
                GROUP BY s.store_id";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['store_id' => $storeId]);
        
        return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
    }
}
