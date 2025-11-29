<?php

namespace Base;

use PDO;
use Exception;

abstract class Repository
{
    protected PDO $db;
    protected string $table;
    protected string $primaryKey = 'id';
    protected string $entityClass;

    // Ctor
    public function __construct(PDO $db) {
        $this->db = $db;
    }

    // Find record by primary key
    public function find($id): ?object {
        $sql = "SELECT * FROM {$this->table} WHERE {$this->primaryKey} = :id LIMIT 1";
        $stmt = $this->db->prepare($sql);
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        
        $data = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return $data ? new $this->entityClass($data) : null;
    }

    // Get all records
    public function all(): array {
        $sql = "SELECT * FROM {$this->table}";
        $stmt = $this->db->query($sql);
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return array_map(fn($data) => new $this->entityClass($data), $results);
    }

    // Find records dengan kondisi tertentu
    public function where(array $conditions = [], ?int $limit = null, ?int $offset = null): array {
        $sql = "SELECT * FROM {$this->table}";
        $bindings = [];
        
        // Build WHERE clause
        if (!empty($conditions)) {
            $whereClauses = [];
            foreach ($conditions as $field => $value) {
                $placeholder = ':' . $field;
                $whereClauses[] = "{$field} = {$placeholder}";
                $bindings[$placeholder] = $value;
            }
            $sql .= " WHERE " . implode(' AND ', $whereClauses);
        }
        
        // Add LIMIT and OFFSET
        if ($limit) {
            $sql .= " LIMIT " . (int)$limit;
            if ($offset) {
                $sql .= " OFFSET " . (int)$offset;
            }
        }
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($bindings);
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return array_map(fn($data) => new $this->entityClass($data), $results);
    }

    // Find first record yang cocok dengan kondisi
    public function first(array $conditions = []): ?object {
        $results = $this->where($conditions, 1);
        return !empty($results) ? $results[0] : null;
    }

    // Create new record dari entity
    public function create(object $entity): ?object {
        $data = $entity->getAllAttributes();
        
        // Remove primary key jika auto increment
        if (isset($data[$this->primaryKey]) && empty($data[$this->primaryKey])) {
            unset($data[$this->primaryKey]);
        }
        
        if (empty($data)) {
            return null;
        }
        
        $fields = array_keys($data);
        $placeholders = array_map(fn($field) => ':' . $field, $fields);
        
        $sql = "INSERT INTO {$this->table} (" . implode(', ', $fields) . ") 
                VALUES (" . implode(', ', $placeholders) . ")";
        
        $stmt = $this->db->prepare($sql);
        
        // Bind values
        foreach ($data as $field => $value) {
            $stmt->bindValue(':' . $field, $value);
        }
        
        if ($stmt->execute()) {
            // Set ID yang baru dibuat ke entity
            $lastId = $this->db->lastInsertId();
            if ($lastId) {
                $entity->{$this->primaryKey} = $lastId;
            }
            
            return $entity;
        }
        
        return null;
    }

    // Update record dari entity
    public function update(object $entity): bool {
    $data = $entity->getAllAttributes();
        $id = $data[$this->primaryKey] ?? null;
        
        if (!$id) {
            throw new Exception("Cannot update entity without {$this->primaryKey}");
        }
        
        // Remove primary key dari data yang akan di-update
        unset($data[$this->primaryKey]);
        
        if (empty($data)) {
            return false;
        }
        
        // Build SET clause
        $setClauses = [];
        foreach (array_keys($data) as $field) {
            $setClauses[] = "{$field} = :{$field}";
        }
        
        $sql = "UPDATE {$this->table} SET " . implode(', ', $setClauses) . 
               " WHERE {$this->primaryKey} = :id";
        
        $stmt = $this->db->prepare($sql);
        
        // Bind data values
        foreach ($data as $field => $value) {
            $stmt->bindValue(':' . $field, $value);
        }
        
        // Bind ID
        $stmt->bindValue(':id', $id);
        
        return $stmt->execute();
    }

    // Delete record by primary key
    public function delete($id): bool {
        $sql = "DELETE FROM {$this->table} WHERE {$this->primaryKey} = :id";
        $stmt = $this->db->prepare($sql);
        $stmt->bindParam(':id', $id);
        
        return $stmt->execute();
    }

    // Count records dengan kondisi tertentu
    public function count(array $conditions = []): int {
        $sql = "SELECT COUNT(*) FROM {$this->table}";
        $bindings = [];
        
        if (!empty($conditions)) {
            $whereClauses = [];
            foreach ($conditions as $field => $value) {
                $placeholder = ':' . $field;
                $whereClauses[] = "{$field} = {$placeholder}";
                $bindings[$placeholder] = $value;
            }
            $sql .= " WHERE " . implode(' AND ', $whereClauses);
        }
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($bindings);
        
        return (int)$stmt->fetchColumn();
    }

    // Begin transaction
    public function beginTransaction(): bool {
        return $this->db->beginTransaction();
    }

    // Commit transaction
    public function commit(): bool {
        return $this->db->commit();
    }

    // Rollback transaction
    public function rollback(): bool {
        return $this->db->rollBack();
    }

    // Execute raw query dan return array of entities
    public function query(string $sql, array $bindings = []): array {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($bindings);
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        return array_map(fn($data) => new $this->entityClass($data), $results);
    }

    // Execute raw query dan return single entity
    public function queryFirst(string $sql, array $bindings = []): ?object {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($bindings);
        $data = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return $data ? new $this->entityClass($data) : null;
    }

    // Execute raw query tanpa return result
    public function execute(string $sql, array $bindings = []): bool {
        $stmt = $this->db->prepare($sql);
        return $stmt->execute($bindings);
    }

    // Execute raw query dan return single row sebagai array (untuk agregat query)
    public function fetchOne(string $sql, array $bindings = []): ?array {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($bindings);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return $result ?: null;
    }
}
