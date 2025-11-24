<?php

namespace Repository\Interface;

interface UserRepositoryInterface
{
    public function find($id): ?object;
    public function all(): array;
    public function create(object $entity): ?object;
    public function update(object $entity): bool;
    public function delete($id): bool;
    
    public function findByEmail(string $email): ?object;
    public function findByUsername(string $username): ?object;
    public function updateBalance(int $userId, float $newBalance): bool;
    public function deductBalance(int $userId, float $amount): bool;
    public function addBalance(int $userId, float $amount): bool;
}
