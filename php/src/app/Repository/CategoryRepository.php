<?php

namespace Repository;

use Base\Repository;
use Entity\Category;
use Repository\Interface\CategoryRepositoryInterface;

class CategoryRepository extends Repository implements CategoryRepositoryInterface
{
    protected string $table = 'categories';
    protected string $primaryKey = 'category_id';
    protected string $entityClass = Category::class;

    // Find category by name
    public function findByName(string $name): ?object {
        return $this->first(['name' => $name]);
    }

    // Get all categories ordered by name
    public function getAllOrdered(): array {
        $sql = "SELECT * FROM {$this->table} ORDER BY name ASC";
        return $this->query($sql);
    }

    // Get categories dengan jumlah products
    public function getCategoriesWithProductCount(): array {
        $sql = "SELECT c.*, COUNT(DISTINCT ci.product_id) as product_count
                FROM {$this->table} c
                LEFT JOIN category_items ci ON c.category_id = ci.category_id
                LEFT JOIN products p ON ci.product_id = p.product_id AND p.deleted_at IS NULL
                GROUP BY c.category_id
                ORDER BY c.name ASC";
        
        $stmt = $this->db->query($sql);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}
