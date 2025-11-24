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
    public function getProductsForSeller(int $storeId, array $filters): array;
    public function searchProducts(string $keyword, ?int $categoryId = null, array $filters = []): array;
    public function updateStock(int $productId, int $quantity): bool;
    public function getProductWithStore(int $productId): ?array;
}
