<?php

namespace Repository;

use Base\Repository;
use Entity\User;
use Repository\Interface\UserRepositoryInterface;
use PDO;
use Exception;
use Exception\InsufficientBalanceException;
use Exception\NotFoundException;

class UserRepository extends Repository implements UserRepositoryInterface
{
    protected string $table = 'users';
    protected string $primaryKey = 'user_id';
    protected string $entityClass = User::class;

    // Find user by email
    public function findByEmail(string $email): ?object {
        return $this->first(['email' => $email]);
    }

    // Find user by username (alias untuk email dalam sistem ini)
    public function findByUsername(string $username): ?object {
        return $this->findByEmail($username);
    }

    // Find user by email termasuk password (untuk autentikasi)
    public function findByEmailWithPassword(string $email): ?array {
        $sql = "SELECT * FROM {$this->table} WHERE email = :email LIMIT 1";
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['email' => $email]);
        
        return $stmt->fetch(PDO::FETCH_ASSOC) ?: null;
    }

    // Create new user dengan hashing password
    public function createUser(array $data): ?object {
        // Hash password jika ada
        if (isset($data['password'])) {
            $data['password'] = password_hash($data['password'], PASSWORD_DEFAULT);
        }
        
        // Set default role jika tidak ada
        if (!isset($data['role'])) {
            $data['role'] = User::ROLE_BUYER;
        }
        
        // Set default balance
        if (!isset($data['balance'])) {
            $data['balance'] = 0;
        }
        
        $user = new User($data);
        return $this->create($user);
    }

    // Verify password
    public function verifyPassword(string $plainPassword, string $hashedPassword): bool {
        if (empty($hashedPassword) || empty($plainPassword)) {
            return false;
        }
        
        return password_verify($plainPassword, $hashedPassword);
    }

    // Check current password untuk user
    public function checkCurrentPassword(int $userId, string $plainPassword): bool {
        $sql = "SELECT password FROM {$this->table} WHERE {$this->primaryKey} = :id";
        $stmt = $this->db->prepare($sql);
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user) {
            return false;
        }
        
        return $this->verifyPassword($plainPassword, $user['password']);
    }

    // Update password user
    public function updatePassword(int $userId, string $newPassword): bool {
        $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);
        
        $sql = "UPDATE {$this->table} SET password = :password WHERE {$this->primaryKey} = :id";
        $stmt = $this->db->prepare($sql);
        
        return $stmt->execute([
            'password' => $hashedPassword,
            'id' => $userId
        ]);
    }

    // Get users by role
    public function getByRole(string $role): array {
        return $this->where(['role' => $role]);
    }

    // Update balance user (set absolute value)
    public function updateBalance(int $userId, float $newBalance): bool {
        $sql = "UPDATE {$this->table} SET balance = :balance WHERE {$this->primaryKey} = :userId";
        $stmt = $this->db->prepare($sql);
        
        return $stmt->execute([
            'balance' => $newBalance,
            'userId' => $userId
        ]);
    }

    // Deduct balance (untuk pembelian)
    public function deductBalance(int $userId, float $amount): bool {
        if ($amount <= 0) {
            throw new Exception('Amount harus lebih dari 0');
        }

        // Update hanya jika balance cukup
        $sql = "UPDATE {$this->table}
                SET balance = balance - :amount
                WHERE {$this->primaryKey} = :userId AND balance >= :amount";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'amount' => $amount,
            'userId' => $userId
        ]);
        
        // Check apakah row ter-update
        if ($stmt->rowCount() === 0) {
            $user = $this->find($userId);
            if (!$user) {
                throw new NotFoundException('User tidak ditemukan saat pengurangan saldo.');
            }
            throw new InsufficientBalanceException($amount, $user->getBalance());
        }

        return true;
    }

    // Add balance (top-up)
    public function addBalance(int $userId, float $amount): bool {
        if ($amount <= 0) {
            throw new Exception('Amount harus lebih dari 0');
        }
        
        $sql = "UPDATE {$this->table}
                SET balance = balance + :amount
                WHERE {$this->primaryKey} = :userId";
        
        $stmt = $this->db->prepare($sql);
        return $stmt->execute([
            'amount' => $amount,
            'userId' => $userId
        ]);
    }

    // Find user by store ID (owner)
    public function findByStoreId(int $storeId): ?object {
        $sql = "SELECT u.*
                FROM {$this->table} u
                JOIN stores s ON u.user_id = s.user_id
                WHERE s.store_id = :store_id
                LIMIT 1";
        
        return $this->queryFirst($sql, ['store_id' => $storeId]);
    }
}
