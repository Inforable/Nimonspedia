<?php

namespace Repository\Interface;

interface CartItemRepositoryInterface
{
    public function find($id): ?object;
    public function all(): array;
    public function create(object $entity): ?object;
    public function update(object $entity): bool;
    public function delete($id): bool;
    
    public function findByBuyerIdAndProductId(int $buyerId, int $productId): ?object;
    public function getCartItems(int $buyerId): array;
    public function clearCart(int $buyerId): bool;
    public function removeItem(int $buyerId, int $productId): bool;
    public function updateQuantity(int $buyerId, int $productId, int $quantity): bool;
}
