<?php

namespace DTO\Request;

class LoginDTO extends RequestDTO
{
    public function __construct(
        public readonly string $email,
        public readonly string $password
    ) {}

    // Validate login data
    public function validate(): array {
        $errors = [];

        if (!filter_var($this->email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Email tidak valid.';
        }

        if (empty($this->password)) {
            $errors['password'] = 'Password wajib diisi.';
        }

        return $errors;
    }
}
