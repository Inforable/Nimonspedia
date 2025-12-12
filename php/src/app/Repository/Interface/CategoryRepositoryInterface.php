<?php

namespace Repository\Interface;

interface CategoryRepositoryInterface
{
    public function find($id): ?object;
    public function all(): array;
    public function create(object $entity): ?object;
    public function update(object $entity): bool;
    public function delete($id): bool;
    
    public function findByName(string $name): ?object;
    public function getAllOrdered(): array;
    public function getCategoriesWithProductCount(): array;
}
