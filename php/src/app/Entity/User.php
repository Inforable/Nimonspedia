<?php

namespace Entity;

use Base\Entity;

class User extends Entity
{
    // Role constants
    const ROLE_BUYER = 'BUYER';
    const ROLE_SELLER = 'SELLER';

    protected array $fillable = [
        'user_id',
        'email',
        'password',
        'role',
        'name',
        'address',
        'balance',
        'created_at',
        'updated_at'
    ];
    
    protected array $hidden = [
        'password'
    ];

    // Get primary key field name
    protected function getPrimaryKey(): string {
        return 'user_id';
    }

    // Get user ID
    public function getId(): ?int {
        return $this->user_id;
    }

    // Get user email
    public function getEmail(): ?string {
        return $this->email;
    }

    // Get user role
    public function getRole(): ?string {
        return $this->role;
    }

    // Get user name
    public function getName(): ?string {
        return $this->name;
    }

    // Set user name
    public function setName(string $name): void {
        $this->name = $name;
    }

    // Get user address
    public function getAddress(): ?string {
        return $this->address;
    }

    // Set user address
    public function setAddress(string $address): void {
        $this->address = $address;
    }

    // Get user password hash
    public function getPassword(): ?string {
        return $this->password;
    }

    // Set user password
    public function setPassword(string $password): void {
        $this->password = $password;
    }

    // Get user balance
    public function getBalance(): float {
        return (float)($this->balance ?? 0);
    }

    // Set user balance
    public function setBalance(float $balance): void {
        $this->balance = $balance;
    }

    // Check apakah user adalah buyer
    public function isBuyer(): bool {
        return $this->role === self::ROLE_BUYER;
    }

    // Check apakah user adalah seller
    public function isSeller(): bool {
        return $this->role === self::ROLE_SELLER;
    }

    // Check apakah balance cukup untuk pembelian
    public function hasEnoughBalance(float $amount): bool {
        return $this->getBalance() >= $amount;
    }
}
