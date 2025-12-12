<?php

namespace DTO\Request;

class AddToCartDTO extends RequestDTO
{
    public function __construct(
        public readonly int $buyer_id,
        public readonly int $product_id,
        public readonly int $quantity
    ) {}

    // Validate add to cart data
    public function validate(): array {
        $errors = [];

        if ($this->quantity <= 0) {
            $errors['quantity'] = 'Quantity harus lebih dari 0.';
        }

        return $errors;
    }
}
