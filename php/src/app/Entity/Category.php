<?php

namespace Entity;

use Base\Entity;

class Category extends Entity
{
    protected array $fillable = [
        'category_id',
        'name',
        'created_at',
        'updated_at'
    ];
    
    protected array $hidden = [];

    // Get primary key field name
    protected function getPrimaryKey(): string {
        return 'category_id';
    }

    // Get category ID
    public function getId(): ?int {
        return $this->category_id;
    }

    // Get category name
    public function getName(): ?string {
        return $this->name;
    }
}
