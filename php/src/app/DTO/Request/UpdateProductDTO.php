<?php

namespace DTO\Request;

class UpdateProductDTO extends RequestDTO
{
    public function __construct(
        public readonly int $product_id,
        public readonly string $product_name,
        public readonly string $description,
        public readonly float $price,
        public readonly int $stock,
        public readonly array $category_ids = [],
        public readonly ?string $image_path = null
    ) {}

    // Validate product data
    public function validate(): array {
        $errors = [];

        if (empty(trim($this->product_name))) {
            $errors['product_name'] = 'Nama produk wajib diisi.';
        }

        if (empty(trim($this->description))) {
            $errors['description'] = 'Deskripsi wajib diisi.';
        }

        if ($this->price <= 0) {
            $errors['price'] = 'Harga harus lebih dari 0.';
        }

        if ($this->stock < 0) {
            $errors['stock'] = 'Stok tidak boleh negatif.';
        }

        return $errors;
    }
}
