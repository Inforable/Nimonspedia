<?php

namespace Entity;

use Base\Entity;

class Product extends Entity
{
    protected array $fillable = [
        'product_id',
        'store_id',
        'product_name',
        'description',
        'price',
        'stock',
        'main_image_path',
        'created_at',
        'updated_at',
        'deleted_at'
    ];
    
    protected array $hidden = [];

    // Get primary key field name
    protected function getPrimaryKey(): string {
        return 'product_id';
    }

    // Get product ID
    public function getId(): ?int {
        return $this->product_id;
    }

    // Get product name
    public function getProductName(): ?string {
        return $this->product_name;
    }

    // Set product name
    public function setProductName(string $name): void {
        $this->product_name = $name;
    }

    // Get description
    public function getDescription(): ?string {
        return $this->description;
    }

    // Set description
    public function setDescription(string $description): void {
        $this->description = $description;
    }

    // Get product price
    public function getPrice(): float {
        return (float)($this->price ?? 0);
    }

    // Set price
    public function setPrice(int $price): void {
        $this->price = $price;
    }

    // Get product stock
    public function getStock(): int {
        return (int)($this->stock ?? 0);
    }

    // Set stock
    public function setStock(int $stock): void {
        $this->stock = $stock;
    }

    // Get main image path
    public function getMainImagePath(): ?string {
        return $this->main_image_path;
    }

    // Set main image path
    public function setMainImagePath(string $path): void {
        $this->main_image_path = $path;
    }

    // Get deleted_at timestamp
    public function getDeletedAt(): ?string {
        return $this->deleted_at;
    }

    // Set deleted_at timestamp (soft delete)
    public function setDeletedAt(?string $timestamp): void {
        $this->deleted_at = $timestamp;
    }

    // Get store ID
    public function getStoreId(): ?int {
        return $this->store_id;
    }

    // Check apakah produk tersedia (ada stock)
    public function isInStock(): bool {
        return $this->getStock() > 0;
    }

    // Check apakah stock cukup untuk quantity tertentu
    public function hasEnoughStock(int $quantity): bool {
        return $this->getStock() >= $quantity;
    }

    // Calculate total price untuk quantity tertentu
    public function calculateTotalPrice(int $quantity): float {
        return $this->getPrice() * $quantity;
    }
}
