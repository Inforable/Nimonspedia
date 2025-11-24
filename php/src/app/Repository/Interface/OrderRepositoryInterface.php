<?php

namespace Repository\Interface;

interface OrderRepositoryInterface
{
    public function find($id): ?object;
    public function all(): array;
    public function create(object $entity): ?object;
    public function update(object $entity): bool;
    public function delete($id): bool;
    
    public function findByBuyerId(int $buyerId, array $filters = []): array;
    public function findByStoreId(int $storeId, array $filters = []): array;
    public function updateStatus(int $orderId, string $status): bool;
    public function getOrderWithItems(int $orderId): ?array;
    public function getOrdersByStatus(string $status): array;
}
