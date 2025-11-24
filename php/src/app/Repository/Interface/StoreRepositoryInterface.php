<?php

namespace Repository\Interface;

interface StoreRepositoryInterface
{
    public function find($id): ?object;
    public function all(): array;
    public function create(object $entity): ?object;
    public function update(object $entity): bool;
    public function delete($id): bool;
    
    public function findByUserId(int $userId): ?object;
    public function searchStores(string $keyword): array;
    public function getStoreWithProductCount(int $storeId): ?array;
}
