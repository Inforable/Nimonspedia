<?php

namespace Service;

use Repository\StoreRepository;
use Repository\ProductRepository;
use Repository\OrderRepository;
use Exception\NotFoundException;

class StoreService
{
    private StoreRepository $storeRepo;
    private ProductRepository $productRepo;
    private OrderRepository $orderRepo;

    // Ctor
    public function __construct(StoreRepository $storeRepo, ProductRepository $productRepo, OrderRepository $orderRepo) {
        $this->storeRepo = $storeRepo;
        $this->productRepo = $productRepo;
        $this->orderRepo = $orderRepo;
    }

    // Get dashboard statistics for seller
    public function getDashboardStats(int $sellerId): array {
        $store = $this->storeRepo->findByUserId($sellerId);
        if (!$store) {
            throw new NotFoundException('Store not found for this seller');
        }

        $storeId = $store->getId();

        // Total products count
        $totalProducts = $this->productRepo->count(['store_id' => $storeId, 'deleted_at' => null]);

        // Pending orders count
        $pendingOrders = $this->orderRepo->count([
            'store_id' => $storeId,
            'status' => 'waiting_approval'
        ]);

        // Low stock products (stock <= 10)
        $lowStockData = $this->productRepo->fetchOne(
            "SELECT COUNT(*) as count FROM products 
             WHERE store_id = :store_id AND stock <= 10 AND deleted_at IS NULL",
            ['store_id' => $storeId]
        );
        $lowStockCount = $lowStockData ? (int)$lowStockData['count'] : 0;

        // Total revenue from completed orders
        $revenueData = $this->orderRepo->fetchOne(
            "SELECT COALESCE(SUM(total_price), 0) as revenue 
             FROM orders 
             WHERE store_id = :store_id AND status IN ('approved', 'on_delivery', 'received')",
            ['store_id' => $storeId]
        );
        $totalRevenue = $revenueData ? (int)$revenueData['revenue'] : 0;

        return [
            'total_products' => $totalProducts,
            'pending_orders' => $pendingOrders,
            'low_stock_products' => $lowStockCount,
            'total_revenue' => $totalRevenue
        ];
    }

    // Get store details by ID
    public function getStoreById(int $storeId): ?array {
        $store = $this->storeRepo->find($storeId);
        return $store ? $store->toArray() : null;
    }

    // Update store details
    public function updateStore(int $sellerId, array $data, ?array $fileData): array {
        $store = $this->storeRepo->findByUserId($sellerId);
        if (!$store) {
            throw new NotFoundException('Store not found for this seller');
        }
        
        return $store->toArray();
    }
}
