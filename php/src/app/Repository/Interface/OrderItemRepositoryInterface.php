<?php

namespace Repository\Interface;

interface OrderItemRepositoryInterface
{
    public function find($id): ?object;
    public function all(): array;
    public function create(object $entity): ?object;
    public function update(object $entity): bool;
    public function delete($id): bool;
    
    public function findByOrderId(int $orderId): array;
    public function createBulk(array $items): bool;
}
