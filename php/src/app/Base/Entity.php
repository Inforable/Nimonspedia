<?php

namespace Base;

abstract class Entity
{
    protected array $attributes = [];
    protected array $fillable = [];
    protected array $hidden = [];

    // Ctor
    public function __construct(array $data = []) {
        $this->fill($data);
    }

    // Fill entity dengan data dari array
    public function fill(array $data): void {
        foreach ($data as $key => $value) {
            if (empty($this->fillable) || in_array($key, $this->fillable)) {
                $this->attributes[$key] = $value;
            }
        }
    }

    // Getter
    public function __get($key): mixed {
        return $this->attributes[$key] ?? null;
    }

    // Setter
    public function __set($key, $value): void {
        if (empty($this->fillable) || in_array($key, $this->fillable)) {
            $this->attributes[$key] = $value;
        }
    }

    // Isset
    public function __isset($key): bool {
        return isset($this->attributes[$key]);
    }

    // Convert entity ke array, excluding hidden fields
    public function toArray(): array {
        $data = $this->attributes;
        
        // Remove hidden fields
        foreach ($this->hidden as $field) {
            unset($data[$field]);
        }
        
        return $data;
    }

    // Get all attributes termasuk hidden fields
    public function getAllAttributes(): array {
        return $this->attributes;
    }

    // Check apakah entity baru (belum punya ID)
    public function isNew(): bool {
        $primaryKey = $this->getPrimaryKey();
        return empty($this->attributes[$primaryKey]);
    }

    // Mendapatkan nama primary key
    protected function getPrimaryKey(): string {
        return 'id';
    }
}
