<?php

namespace DTO\Request;

class RegisterUserDTO extends RequestDTO
{
    public function __construct(
        public readonly string $email,
        public readonly string $password,
        public readonly string $password_confirm,
        public readonly string $name,
        public readonly string $role,
        public readonly ?string $address = null,
        public readonly ?string $store_name = null,
        public readonly ?string $store_description = null
    ) {}

    // Validate registration data
    public function validate(): array {
        $errors = [];

        if (!filter_var($this->email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Email tidak valid.';
        }

        if (strlen($this->password) < 8) {
            $errors['password'] = 'Password minimal 8 karakter.';
        }

        if ($this->password !== $this->password_confirm) {
            $errors['password_confirm'] = 'Konfirmasi password tidak cocok.';
        }

        if (empty(trim($this->name))) {
            $errors['name'] = 'Nama wajib diisi.';
        }

        if (!in_array($this->role, ['BUYER', 'SELLER'])) {
            $errors['role'] = 'Role tidak valid.';
        }

        // Seller-specific required fields
        if ($this->role === 'SELLER') {
            if (empty(trim($this->store_name))) {
                $errors['store_name'] = 'Nama toko wajib diisi untuk seller.';
            }
            if (empty(trim($this->store_description))) {
                $errors['store_description'] = 'Deskripsi toko wajib diisi untuk seller.';
            }
        }

        return $errors;
    }
}
