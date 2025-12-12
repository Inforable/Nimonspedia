<?php

namespace Entity;

use Base\Entity;

class Store extends Entity
{
    protected array $fillable = [
        'store_id',
        'user_id',
        'store_name',
        'store_description',
        'store_logo_path',
        'balance',
        'created_at',
        'updated_at'
    ];
    
    protected array $hidden = [];

    // Get primary key field name
    protected function getPrimaryKey(): string {
        return 'store_id';
    }

    // Get store ID
    public function getId(): ?int {
        return $this->store_id;
    }

    // Get store name
    public function getStoreName(): ?string {
        return $this->store_name;
    }

    // Set store name
    public function setStoreName(string $name): void {
        $this->store_name = $name;
    }

    // Get user ID (owner)
    public function getUserId(): ?int {
        return $this->user_id;
    }

    // Get store description
    public function getStoreDescription(): ?string {
        return $this->store_description;
    }

    // Set store description
    public function setStoreDescription(string $description): void {
        $this->store_description = $description;
    }

    // Get store logo path
    public function getStoreLogoPath(): ?string {
        return $this->store_logo_path;
    }

    // Set store logo path
    public function setStoreLogoPath(string $path): void {
        $this->store_logo_path = $path;
    }

    // Get store balance
    public function getBalance(): float {
        return (float)($this->balance ?? 0);
    }
}
