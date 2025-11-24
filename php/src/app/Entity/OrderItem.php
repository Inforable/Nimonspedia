<?php

namespace Entity;

use Base\Entity;

class OrderItem extends Entity
{
    protected array $fillable = [
        'order_item_id',
        'order_id',
        'product_id',
        'product_name',
        'product_price',
        'quantity',
        'subtotal',
        'created_at'
    ];
    
    protected array $hidden = [];

    // Get primary key field name
    protected function getPrimaryKey(): string {
        return 'order_item_id';
    }

    // Get order item ID
    public function getId(): ?int {
        return $this->order_item_id;
    }

    // Get order ID
    public function getOrderId(): ?int {
        return $this->order_id;
    }

    // Get product ID
    public function getProductId(): ?int {
        return $this->product_id;
    }

    // Get product name
    public function getProductName(): ?string {
        return $this->product_name;
    }

    // Get product price
    public function getProductPrice(): float {
        return (float)($this->product_price ?? 0);
    }

    // Get quantity
    public function getQuantity(): int {
        return (int)($this->quantity ?? 0);
    }

    // Get subtotal
    public function getSubtotal(): float {
        return (float)($this->subtotal ?? 0);
    }

    // Calculate subtotal dari price dan quantity
    public function calculateSubtotal(): float {
        return $this->getProductPrice() * $this->getQuantity();
    }
}
