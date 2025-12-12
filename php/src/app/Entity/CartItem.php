<?php

namespace Entity;

use Base\Entity;

class CartItem extends Entity
{
    protected array $fillable = [
        'cart_item_id',
        'buyer_id',
        'product_id',
        'quantity',
        'created_at',
        'updated_at'
    ];
    
    protected array $hidden = [];

    // Get primary key field name
    protected function getPrimaryKey(): string {
        return 'cart_item_id';
    }

    // Get cart item ID
    public function getId(): ?int {
        return $this->cart_item_id;
    }

    // Get buyer ID
    public function getBuyerId(): ?int {
        return $this->buyer_id;
    }

    // Get product ID
    public function getProductId(): ?int {
        return $this->product_id;
    }

    // Get quantity
    public function getQuantity(): int {
        return (int)($this->quantity ?? 0);
    }

    // Set quantity
    public function setQuantity(int $quantity): void {
        $this->quantity = $quantity;
    }

    // Increase quantity
    public function increaseQuantity(int $amount = 1): void {
        $this->quantity = $this->getQuantity() + $amount;
    }

    // Decrease quantity
    public function decreaseQuantity(int $amount = 1): void {
        $newQuantity = $this->getQuantity() - $amount;
        $this->quantity = max(0, $newQuantity);
    }
}
