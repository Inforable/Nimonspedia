<?php

namespace Repository;

use Base\Repository;
use Entity\Order;
use Repository\Interface\OrderRepositoryInterface;
use PDO;

class OrderRepository extends Repository implements OrderRepositoryInterface
{
    protected string $table = 'orders';
    protected string $primaryKey = 'order_id';
    protected string $entityClass = Order::class;

    // Find orders by buyer ID dengan filter dan pagination
    public function findByBuyerId(int $buyerId, array $filters = []): array {
        $sql = "SELECT o.*, s.store_name, s.store_logo_path
                FROM {$this->table} o
                JOIN stores s ON o.store_id = s.store_id
                WHERE o.buyer_id = :buyer_id";
        
        $bindings = ['buyer_id' => $buyerId];
        
        // Filter by status
        if (!empty($filters['status'])) {
            $sql .= " AND o.status = :status";
            $bindings['status'] = $filters['status'];
        }
        
        // Filter by date range
        if (!empty($filters['start_date'])) {
            $sql .= " AND o.created_at >= :start_date";
            $bindings['start_date'] = $filters['start_date'];
        }
        
        if (!empty($filters['end_date'])) {
            $sql .= " AND o.created_at <= :end_date";
            $bindings['end_date'] = $filters['end_date'];
        }
        
        // Sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = strtoupper($filters['sort_order'] ?? 'DESC');
        
        $allowedSortBy = ['order_id', 'created_at', 'total_price', 'status'];
        if (!in_array($sortBy, $allowedSortBy)) {
            $sortBy = 'created_at';
        }
        
        if (!in_array($sortOrder, ['ASC', 'DESC'])) {
            $sortOrder = 'DESC';
        }
        
        $sql .= " ORDER BY o.{$sortBy} {$sortOrder}";
        
        // Pagination
        if (isset($filters['page']) && isset($filters['limit'])) {
            $page = max(1, (int)$filters['page']);
            $limit = max(1, min(100, (int)$filters['limit']));
            $offset = ($page - 1) * $limit;
            
            $sql .= " LIMIT :limit OFFSET :offset";
            $bindings['limit'] = $limit;
            $bindings['offset'] = $offset;
        }
        
        $stmt = $this->db->prepare($sql);
        
        foreach ($bindings as $key => $value) {
            $type = is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR;
            $stmt->bindValue(':' . $key, $value, $type);
        }
        
        $stmt->execute();
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Convert ke entities (tapi return dengan data tambahan store)
        return $results;
    }

    // Find orders by store ID dengan filter dan pagination
    public function findByStoreId(int $storeId, array $filters = []): array {

        $sql = "SELECT o.*, u.name as buyer_name, u.email as buyer_email
                FROM {$this->table} o
                JOIN users u ON o.buyer_id = u.user_id
                WHERE o.store_id = :store_id";
        
        $bindings = ['store_id' => $storeId];
        
        // Filter by status
        if (!empty($filters['status'])) {
            $sql .= " AND o.status = :status";
            $bindings['status'] = $filters['status'];
        }
        
        // Filter by date range
        if (!empty($filters['start_date'])) {
            $sql .= " AND o.created_at >= :start_date";
            $bindings['start_date'] = $filters['start_date'];
        }
        
        if (!empty($filters['end_date'])) {
            $sql .= " AND o.created_at <= :end_date";
            $bindings['end_date'] = $filters['end_date'];
        }
        
        // Sorting
        $sortBy = $filters['sort_by'] ?? 'created_at';
        $sortOrder = strtoupper($filters['sort_order'] ?? 'DESC');
        
        $allowedSortBy = ['order_id', 'created_at', 'total_price', 'status'];
        if (!in_array($sortBy, $allowedSortBy)) {
            $sortBy = 'created_at';
        }
        
        if (!in_array($sortOrder, ['ASC', 'DESC'])) {
            $sortOrder = 'DESC';
        }
        
        $sql .= " ORDER BY o.{$sortBy} {$sortOrder}";
        
        // Pagination
        if (isset($filters['page']) && isset($filters['limit'])) {
            $page = max(1, (int)$filters['page']);
            $limit = max(1, min(100, (int)$filters['limit']));
            $offset = ($page - 1) * $limit;
            
            $sql .= " LIMIT :limit OFFSET :offset";
            $bindings['limit'] = $limit;
            $bindings['offset'] = $offset;
        }
        
        $stmt = $this->db->prepare($sql);
        
        foreach ($bindings as $key => $value) {
            $type = is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR;
            $stmt->bindValue(':' . $key, $value, $type);
        }
        
        $stmt->execute();
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Update order status
    public function updateStatus(int $orderId, string $status): bool {
        $sql = "UPDATE {$this->table} 
                SET status = :status, updated_at = CURRENT_TIMESTAMP 
                WHERE {$this->primaryKey} = :order_id";
        
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([
            'status' => $status,
            'order_id' => $orderId
        ]);
    }

    // Get order dengan items (JOIN dengan order_items)
    public function getOrderWithItems(int $orderId): ?array {
        // Get order data
        $sql = "SELECT o.*, s.store_name, s.store_logo_path, u.name as buyer_name
                FROM {$this->table} o
                JOIN stores s ON o.store_id = s.store_id
                JOIN users u ON o.buyer_id = u.user_id
                WHERE o.{$this->primaryKey} = :order_id";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['order_id' => $orderId]);
        $order = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$order) {
            return null;
        }
        
        // Get order items
        $sql = "SELECT oi.*, p.main_image_path as product_image
                FROM order_items oi
                LEFT JOIN products p ON oi.product_id = p.product_id
                WHERE oi.order_id = :order_id";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['order_id' => $orderId]);
        $order['items'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return $order;
    }

    // Get orders by status
    public function getOrdersByStatus(string $status): array {
        return $this->where(['status' => $status]);
    }

    // Get order statistics untuk seller
    public function getStoreStatistics(int $storeId): array {
        $sql = "SELECT 
                    COUNT(*) as total_orders,
                    COUNT(CASE WHEN status = :waiting THEN 1 END) as pending_orders,
                    COUNT(CASE WHEN status = :approved THEN 1 END) as approved_orders,
                    COUNT(CASE WHEN status = :rejected THEN 1 END) as rejected_orders,
                    COALESCE(SUM(CASE WHEN status = :approved_sum THEN total_price ELSE 0 END), 0) as total_revenue
                FROM {$this->table}
                WHERE store_id = :store_id";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'store_id' => $storeId,
            'waiting' => Order::STATUS_WAITING_APPROVAL,
            'approved' => Order::STATUS_APPROVED,
            'rejected' => Order::STATUS_REJECTED,
            'approved_sum' => Order::STATUS_APPROVED
        ]);
        
        return $stmt->fetch(PDO::FETCH_ASSOC) ?: [];
    }
}
