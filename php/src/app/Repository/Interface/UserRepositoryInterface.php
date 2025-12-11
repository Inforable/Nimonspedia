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
    public function findByEmailWithPassword(string $email): ?array;
    public function createUser(array $data): ?object;
    public function verifyPassword(string $plainPassword, string $hashedPassword): bool;
    public function checkCurrentPassword(int $userId, string $plainPassword): bool;
    public function updatePassword(int $userId, string $newPassword): bool;
    public function getByRole(string $role): array;
    public function updateBalance(int $userId, float $newBalance): bool;
    public function deductBalance(int $userId, float $amount): bool;
    public function addBalance(int $userId, float $amount): bool;
    public function findByStoreId(int $storeId): ?object;
}
