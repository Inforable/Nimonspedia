<?php

namespace DTO\Request;

class CheckoutDTO extends RequestDTO
{
    public function __construct(
        public readonly int $buyer_id,
        public readonly string $shipping_address,
        public readonly int $confirmed_total_price
    ) {}

    // Validate checkout data
    public function validate(): array {
        $errors = [];

        if (empty(trim($this->shipping_address))) {
            $errors['shipping_address'] = 'Alamat pengiriman wajib diisi.';
        }

        if ($this->confirmed_total_price <= 0) {
            $errors['confirmed_total_price'] = 'Total harga tidak valid.';
        }

        return $errors;
    }
}
