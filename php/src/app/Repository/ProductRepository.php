<?php

namespace Repository;

use Base\Repository;
use Entity\Product;
use Repository\Interface\ProductRepositoryInterface;
use Service\CacheService;
use PDO;
use Exception;

class ProductRepository extends Repository implements ProductRepositoryInterface
{
    protected string $table = 'products';
    protected string $primaryKey = 'product_id';
    protected string $entityClass = Product::class;
    private ?CacheService $cache;

    public function __construct(\PDO $db, CacheService $cache = null)
    {
        parent::__construct($db);
        $this->cache = $cache;
    }

    // Find products by store ID
    public function findByStoreId(int $storeId): array {
        $sql = "SELECT * FROM {$this->table} WHERE store_id = :store_id AND deleted_at IS NULL";
        return $this->query($sql, ['store_id' => $storeId]);
    }

    // Get products untuk seller dengan filter, sorting, dan pagination
    public function getProductsForSeller(int $storeId, array $filters, $auctionRepo = null): array {
        $sql = "SELECT p.* FROM {$this->table} p WHERE p.store_id = :store_id AND p.deleted_at IS NULL";
        $bindings = [':store_id' => $storeId];
        
        // Filter search
        if (!empty($filters['search'])) {
            $sql .= " AND (LOWER(p.product_name) LIKE LOWER(:search) OR LOWER(p.description) LIKE LOWER(:search))";
            $bindings[':search'] = '%' . $filters['search'] . '%';
        }
        
        // Filter category
        if (!empty($filters['category_id'])) {
            $sql .= " AND EXISTS (
                SELECT 1 FROM category_items ci 
                WHERE ci.product_id = p.product_id 
                AND ci.category_id = :category_id
            )";
            $bindings[':category_id'] = $filters['category_id'];
        }
        
        // Count total untuk pagination
        $countSql = "SELECT COUNT(*) as total FROM ({$sql}) as filtered";
        $countStmt = $this->db->prepare($countSql);
        foreach ($bindings as $key => $value) {
            $countStmt->bindValue($key, $value);
        }
        $countStmt->execute();
        $totalItems = (int)$countStmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = strtoupper($filters['sort_order'] ?? 'DESC');
        
        // Validasi sort_by untuk security
        $allowedSortBy = ['product_name', 'price', 'stock', 'created_at'];
        if (!in_array($sortBy, $allowedSortBy)) {
            $sortBy = 'created_at';
        }
        
        // Validasi sort_order
        if (!in_array($sortOrder, ['ASC', 'DESC'])) {
            $sortOrder = 'DESC';
        }
        
        $sql .= " ORDER BY p.{$sortBy} {$sortOrder}";
        
        // Pagination
        $page = max(1, (int)($filters['page'] ?? 1));
        $limit = max(1, min(50, (int)($filters['limit'] ?? 10)));
        $offset = ($page - 1) * $limit;
        
        $sql .= " LIMIT :limit OFFSET :offset";
        
        $stmt = $this->db->prepare($sql);
        
        foreach ($bindings as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $products = array_map(fn($data) => new Product($data), $results);
        
        // Tambahkan categories dan auction status untuk setiap product
        $productsWithCategories = [];
        foreach ($products as $product) {
            $productData = $product->toArray();
            $productData['categories'] = $this->getProductCategories($product->getId());
            
            // Check if product has active auction
            if ($auctionRepo) {
                $activeAuction = $auctionRepo->getActiveAuctionByProductId($product->getId());
                $productData['has_active_auction'] = $activeAuction !== null;
                $productData['auction_status'] = $activeAuction ? $activeAuction['status'] : null;
            } else {
                $productData['has_active_auction'] = false;
                $productData['auction_status'] = null;
            }
            
            $productsWithCategories[] = $productData;
        }
        
        return [
            'products' => $productsWithCategories,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total_items' => $totalItems,
                'total_pages' => ceil($totalItems / $limit)
            ]
        ];
    }

    // Get products untuk discovery page dengan filter lengkap
    public function getProductsForDiscovery(array $filters): array {
        // Try to get from cache first
        if ($this->cache && $this->cache->isEnabled()) {
            $cacheKey = CacheService::productListKey($filters);
            $cached = $this->cache->get($cacheKey);
            
            if ($cached !== null) {
                error_log('[ProductRepository] Cache HIT for key: ' . $cacheKey);
                return $cached;
            }
            
            error_log('[ProductRepository] Cache MISS for key: ' . $cacheKey);
        }
        
        // Cache miss - query database
        $sql = "SELECT 
                    p.*,
                    s.store_name,
                    s.store_logo_path
                FROM {$this->table} p
                JOIN stores s ON p.store_id = s.store_id
                WHERE p.deleted_at IS NULL";

        $bindings = [];
        
        // Search keyword
        if (!empty($filters['search'])) {
            $sql .= " AND (LOWER(p.product_name) LIKE LOWER(:search) OR LOWER(p.description) LIKE LOWER(:search))";
            $bindings[':search'] = '%' . $filters['search'] . '%';
        }
        
        // Filter category
        if (!empty($filters['category_id'])) {
            $sql .= " AND EXISTS (
                        SELECT 1 FROM category_items ci 
                        WHERE ci.product_id = p.product_id 
                        AND ci.category_id = :category_id
                    )";
            $bindings[':category_id'] = $filters['category_id'];
        }

        // Filter price range
        if (!empty($filters['min_price']) && is_numeric($filters['min_price'])) {
            $sql .= " AND p.price >= :min_price";
            $bindings[':min_price'] = (int)$filters['min_price'];
        }

        if (!empty($filters['max_price']) && is_numeric($filters['max_price'])) {
            $sql .= " AND p.price <= :max_price";
            $bindings[':max_price'] = (int)$filters['max_price'];
        }
        
        // Count total
        $countSql = "SELECT COUNT(DISTINCT p.product_id) as total 
                     FROM {$this->table} p
                     JOIN stores s ON p.store_id = s.store_id 
                     WHERE p.deleted_at IS NULL";
        
        // Apply same filters to count
        if (!empty($filters['search'])) {
            $countSql .= " AND (LOWER(p.product_name) LIKE LOWER(:search) OR LOWER(p.description) LIKE LOWER(:search))";
        }
        if (!empty($filters['category_id'])) {
            $countSql .= " AND EXISTS (SELECT 1 FROM category_items ci WHERE ci.product_id = p.product_id AND ci.category_id = :category_id)";
        }
        if (!empty($filters['min_price'])) {
            $countSql .= " AND p.price >= :min_price";
        }
        if (!empty($filters['max_price'])) {
            $countSql .= " AND p.price <= :max_price";
        }

        $countStmt = $this->db->prepare($countSql);
        $countStmt->execute($bindings);
        $totalItems = (int)$countStmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = strtoupper($filters['sort_order'] ?? 'DESC');
        
        $allowedSortBy = ['product_name', 'price', 'created_at'];
        if (!in_array($sortBy, $allowedSortBy)) {
            $sortBy = 'created_at';
        }
        
        if (!in_array($sortOrder, ['ASC', 'DESC'])) {
            $sortOrder = 'DESC';
        }
        
        $sql .= " ORDER BY p.{$sortBy} {$sortOrder}";
        
        // Pagination
        $page = max(1, (int)($filters['page'] ?? 1));
        $limit = max(1, min(50, (int)($filters['limit'] ?? 12)));
        $offset = ($page - 1) * $limit;
        
        $sql .= " LIMIT :limit OFFSET :offset";
        $bindings[':limit'] = $limit;
        $bindings[':offset'] = $offset;
        
        $stmt = $this->db->prepare($sql);
        foreach ($bindings as $key => $value) {
            $stmt->bindValue($key, $value, (is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR));
        }
        
        $stmt->execute();
        $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Batch load categories untuk semua products
        if (!empty($products)) {
            $productIds = array_column($products, 'product_id');
            $categoriesMap = $this->batchLoadCategories($productIds);
            
            foreach ($products as &$product) {
                $product['categories'] = $categoriesMap[$product['product_id']] ?? [];
            }
        }
        
        $result = [
            'products' => $products,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total_items' => $totalItems,
                'total_pages' => ceil($totalItems / $limit)
            ]
        ];
        
        // Store in cache with 5 minute TTL
        if ($this->cache && $this->cache->isEnabled()) {
            $cacheKey = CacheService::productListKey($filters);
            $this->cache->set($cacheKey, $result, 300); // 5 minutes
            error_log('[ProductRepository] Cached result for key: ' . $cacheKey);
        }
        
        return $result;
    }

    // Search products untuk discovery/public dengan filter
    public function searchProducts(string $keyword, ?int $categoryId = null, array $filters = []): array {
        $sql = "SELECT 
                    p.*,
                    s.store_name,
                    s.store_logo_path
                FROM {$this->table} p
                JOIN stores s ON p.store_id = s.store_id
                WHERE p.deleted_at IS NULL";

        $bindings = [];
        
        // Search keyword
        if (!empty($keyword)) {
            $sql .= " AND (LOWER(p.product_name) LIKE LOWER(:search) OR LOWER(p.description) LIKE LOWER(:search))";
            $bindings[':search'] = '%' . $keyword . '%';
        }
        
        // Filter category
        if ($categoryId) {
            $sql .= " AND EXISTS (
                        SELECT 1 FROM category_items ci 
                        WHERE ci.product_id = p.product_id 
                        AND ci.category_id = :category_id
                    )";
            $bindings[':category_id'] = $categoryId;
        }
        
        // Filter store
        if (!empty($filters['store_id'])) {
            $sql .= " AND p.store_id = :store_id";
            $bindings[':store_id'] = $filters['store_id'];
        }

        // Filter price range
        if (!empty($filters['min_price']) && is_numeric($filters['min_price'])) {
            $sql .= " AND p.price >= :min_price";
            $bindings[':min_price'] = (int)$filters['min_price'];
        }

        if (!empty($filters['max_price']) && is_numeric($filters['max_price'])) {
            $sql .= " AND p.price <= :max_price";
            $bindings[':max_price'] = (int)$filters['max_price'];
        }
        
        // Count total
        $countSql = "SELECT COUNT(DISTINCT p.product_id) as total 
                     FROM {$this->table} p
                     JOIN stores s ON p.store_id = s.store_id 
                     WHERE p.deleted_at IS NULL";
        
        // Apply same filters to count
        if (!empty($keyword)) {
            $countSql .= " AND (LOWER(p.product_name) LIKE LOWER(:search) OR LOWER(p.description) LIKE LOWER(:search))";
        }
        if ($categoryId) {
            $countSql .= " AND EXISTS (SELECT 1 FROM category_items ci WHERE ci.product_id = p.product_id AND ci.category_id = :category_id)";
        }
        if (!empty($filters['store_id'])) {
            $countSql .= " AND p.store_id = :store_id";
        }
        if (!empty($filters['min_price'])) {
            $countSql .= " AND p.price >= :min_price";
        }
        if (!empty($filters['max_price'])) {
            $countSql .= " AND p.price <= :max_price";
        }

        $countStmt = $this->db->prepare($countSql);
        $countStmt->execute($bindings);
        $totalItems = (int)$countStmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = strtoupper($filters['sort_order'] ?? 'DESC');
        
        $allowedSortBy = ['product_name', 'price', 'created_at'];
        if (!in_array($sortBy, $allowedSortBy)) {
            $sortBy = 'created_at';
        }
        
        if (!in_array($sortOrder, ['ASC', 'DESC'])) {
            $sortOrder = 'DESC';
        }
        
        $sql .= " ORDER BY p.{$sortBy} {$sortOrder}";
        
        // Pagination
        $page = max(1, (int)($filters['page'] ?? 1));
        $limit = max(1, min(50, (int)($filters['limit'] ?? 12)));
        $offset = ($page - 1) * $limit;
        
        $sql .= " LIMIT :limit OFFSET :offset";
        $bindings[':limit'] = $limit;
        $bindings[':offset'] = $offset;
        
        $stmt = $this->db->prepare($sql);
        foreach ($bindings as $key => $value) {
            $stmt->bindValue($key, $value, (is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR));
        }
        
        $stmt->execute();
        $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Batch load categories untuk semua products
        if (!empty($products)) {
            $productIds = array_column($products, 'product_id');
            $categoriesMap = $this->batchLoadCategories($productIds);
            
            foreach ($products as &$product) {
                $product['categories'] = $categoriesMap[$product['product_id']] ?? [];
            }
        }
        
        return [
            'products' => $products,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total_items' => $totalItems,
                'total_pages' => ceil($totalItems / $limit)
            ]
        ];
    }

    // Get product dengan informasi store
    public function getProductWithStore(int $productId): ?array {
        $sql = "SELECT 
                    p.*,
                    s.store_id,
                    s.store_name,
                    s.store_logo_path,
                    s.store_description
                FROM {$this->table} p
                JOIN stores s ON p.store_id = s.store_id
                WHERE p.{$this->primaryKey} = :product_id AND p.deleted_at IS NULL";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['product_id' => $productId]);
        
        $product = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$product) {
            return null;
        }
        
        // Add categories
        $product['categories'] = $this->getProductCategories($productId);
        
        return $product;
    }

    // Update stock produk (reduce untuk order)
    public function updateStock(int $productId, int $quantity): bool {
        // Reduce stock atomically
        $sql = "UPDATE {$this->table}
                SET stock = stock - :quantity
                WHERE {$this->primaryKey} = :product_id 
                AND stock >= :quantity
                AND deleted_at IS NULL";
        
        $stmt = $this->db->prepare($sql);
        $success = $stmt->execute([
            'quantity' => $quantity,
            'product_id' => $productId
        ]);
        
        // Check if any row was affected
        return $success && $stmt->rowCount() > 0;
    }

    // Get categories untuk satu product
    public function getProductCategories(int $productId): array {
        $sql = "SELECT c.category_id, c.name
                FROM categories c
                JOIN category_items ci ON c.category_id = ci.category_id
                WHERE ci.product_id = :product_id
                ORDER BY c.name ASC";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['product_id' => $productId]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Batch load categories untuk multiple products (untuk performance)
    private function batchLoadCategories(array $productIds): array {
        if (empty($productIds)) {
            return [];
        }
        
        $placeholders = implode(',', array_fill(0, count($productIds), '?'));
        
        $sql = "SELECT ci.product_id, c.category_id, c.name
                FROM categories c
                JOIN category_items ci ON c.category_id = ci.category_id
                WHERE ci.product_id IN ($placeholders)
                ORDER BY c.name ASC";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($productIds);
        $categoriesData = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Map categories ke product ID
        $categoryMap = [];
        foreach ($categoriesData as $cat) {
            $categoryMap[$cat['product_id']][] = $cat;
        }
        
        return $categoryMap;
    }

    // Add category ke product
    public function addCategory(int $productId, int $categoryId): bool {
        try {
            // Check jika sudah ada
            $sql = "SELECT 1 FROM category_items 
                    WHERE product_id = :product_id AND category_id = :category_id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['product_id' => $productId, 'category_id' => $categoryId]);
            
            if ($stmt->fetch()) {
                return true; // Already exists
            }
            
            // Insert new
            $sql = "INSERT INTO category_items (product_id, category_id) 
                    VALUES (:product_id, :category_id)";
            $stmt = $this->db->prepare($sql);
            
            return $stmt->execute([
                'product_id' => $productId,
                'category_id' => $categoryId
            ]);
            
        } catch (Exception $e) {
            error_log('Error addCategory: ' . $e->getMessage());
            return false;
        }
    }

    // Remove category dari product
    public function removeCategory(int $productId, int $categoryId): bool {
        $sql = "DELETE FROM category_items 
                WHERE product_id = :product_id AND category_id = :category_id";
        $stmt = $this->db->prepare($sql);
        
        return $stmt->execute([
            'product_id' => $productId,
            'category_id' => $categoryId
        ]);
    }

    // Sync categories untuk product (replace all)
    public function syncCategories(int $productId, array $categoryIds): bool {
        try {
            $this->beginTransaction();
            
            // Delete existing categories
            $sql = "DELETE FROM category_items WHERE product_id = :product_id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['product_id' => $productId]);
            
            // Insert new categories
            if (!empty($categoryIds)) {
                $sql = "INSERT INTO category_items (product_id, category_id) VALUES (:product_id, :category_id)";
                $stmt = $this->db->prepare($sql);
                
                foreach ($categoryIds as $categoryId) {
                    $stmt->execute([
                        'product_id' => $productId,
                        'category_id' => $categoryId
                    ]);
                }
            }
            
            $this->commit();
            return true;
            
        } catch (Exception $e) {
            $this->rollback();
            error_log('Error syncCategories: ' . $e->getMessage());
            return false;
        }
    }
}
