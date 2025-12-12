<?php

namespace Repository\Interface;

interface ProductRepositoryInterface
{
    public function find($id): ?object;
    public function all(): array;
    public function create(object $entity): ?object;
    public function update(object $entity): bool;
    public function delete($id): bool;
    
    public function findByStoreId(int $storeId): array;
    public function getProductsForSeller(int $storeId, array $filters, $auctionRepo = null): array;
    public function getProductsForDiscovery(array $filters): array;
    public function searchProducts(string $keyword, ?int $categoryId = null, array $filters = []): array;
    public function getProductWithStore(int $productId): ?array;
    public function updateStock(int $productId, int $quantity): bool;
    public function getProductCategories(int $productId): array;
    public function addCategory(int $productId, int $categoryId): bool;
    public function removeCategory(int $productId, int $categoryId): bool;
    public function syncCategories(int $productId, array $categoryIds): bool;
}
