<?php

namespace Repository\Interface;

interface AuctionRepositoryInterface
{
    public function find($id): ?object;
    public function all(): array;
    public function create(object $entity): ?object;
    public function update(object $entity): bool;
    public function delete($id): bool;
    
    public function getActiveAuctionByProductId(int $productId): ?array;
    public function getAuctionWithProduct(int $auctionId): ?array;
    public function hasActiveAuction(int $productId): bool;
    public function getAuctionsByStore(int $storeId, ?string $status = null): array;
    public function getBidCount(int $auctionId): int;
}
