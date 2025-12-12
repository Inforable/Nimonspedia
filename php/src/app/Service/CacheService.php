<?php

namespace Service;

use Redis;
use Exception;

class CacheService
{
    private ?Redis $redis = null;
    private bool $enabled = false;
    private int $defaultTTL = 300; // 5 minutes default

    public function __construct()
    {
        $this->connect();
    }

    // Connect to Redis server
    private function connect(): void
    {
        try {
            $this->redis = new Redis();
            $host = getenv('REDIS_HOST') ?: 'redis';
            $port = (int)(getenv('REDIS_PORT') ?: 6379);
            
            $connected = $this->redis->connect($host, $port, 2.0); // 2 second timeout
            
            if ($connected) {
                $this->enabled = true;
                error_log('[CacheService] Connected to Redis at ' . $host . ':' . $port);
            } else {
                error_log('[CacheService] Failed to connect to Redis');
                $this->enabled = false;
            }
        } catch (Exception $e) {
            error_log('[CacheService] Redis connection error: ' . $e->getMessage());
            $this->enabled = false;
            $this->redis = null;
        }
    }

    // Check if cache is enabled
    public function isEnabled(): bool
    {
        return $this->enabled && $this->redis !== null;
    }

    // Get value from cache
    public function get(string $key)
    {
        if (!$this->isEnabled()) {
            return null;
        }

        try {
            $value = $this->redis->get($key);
            
            if ($value === false) {
                return null;
            }

            // Try to unserialize, if it fails return as string
            $unserialized = @unserialize($value);
            return $unserialized !== false ? $unserialized : $value;
            
        } catch (Exception $e) {
            error_log('[CacheService] Get error: ' . $e->getMessage());
            return null;
        }
    }

    // Set value in cache with optional TTL
    public function set(string $key, $value, int $ttl = null): bool
    {
        if (!$this->isEnabled()) {
            return false;
        }

        try {
            $ttl = $ttl ?? $this->defaultTTL;
            $serialized = serialize($value);
            
            return $this->redis->setex($key, $ttl, $serialized);
            
        } catch (Exception $e) {
            error_log('[CacheService] Set error: ' . $e->getMessage());
            return false;
        }
    }

    // Delete key from cache
    public function delete(string $key): bool
    {
        if (!$this->isEnabled()) {
            return false;
        }

        try {
            return $this->redis->del($key) > 0;
        } catch (Exception $e) {
            error_log('[CacheService] Delete error: ' . $e->getMessage());
            return false;
        }
    }

    // Delete keys by pattern
    public function deletePattern(string $pattern): int
    {
        if (!$this->isEnabled()) {
            return 0;
        }

        try {
            $keys = $this->redis->keys($pattern);
            if (empty($keys)) {
                return 0;
            }
            
            return $this->redis->del($keys);
        } catch (Exception $e) {
            error_log('[CacheService] Delete pattern error: ' . $e->getMessage());
            return 0;
        }
    }

    // Check if key exists
    public function exists(string $key): bool
    {
        if (!$this->isEnabled()) {
            return false;
        }

        try {
            return $this->redis->exists($key) > 0;
        } catch (Exception $e) {
            error_log('[CacheService] Exists error: ' . $e->getMessage());
            return false;
        }
    }

    // Flush entire cache
    public function flush(): bool
    {
        if (!$this->isEnabled()) {
            return false;
        }

        try {
            return $this->redis->flushDB();
        } catch (Exception $e) {
            error_log('[CacheService] Flush error: ' . $e->getMessage());
            return false;
        }
    }

    // Remember pattern: get from cache or compute and store
    public function remember(string $key, callable $callback, int $ttl = null)
    {
        // Try to get from cache first
        $cached = $this->get($key);
        
        if ($cached !== null) {
            return $cached;
        }

        // If not in cache, call the callback to get fresh data
        $value = $callback();
        
        // Store in cache
        $this->set($key, $value, $ttl);
        
        return $value;
    }

    // Generate cache key for product list with filters
    public static function productListKey(array $filters): string
    {
        ksort($filters); // Sort to ensure consistent keys
        $filterString = http_build_query($filters);
        return 'products:list:' . md5($filterString);
    }

    // Generate cache key for product detail
    public static function productDetailKey(int $productId): string
    {
        return 'products:detail:' . $productId;
    }

    // Generate cache key for all categories
    public static function categoriesKey(): string
    {
        return 'categories:all';
    }

    // Invalidate product caches
    public function invalidateProductCaches(int $productId = null): int
    {
        $deletedCount = 0;
        
        // Delete all product list caches (they may contain this product)
        $deletedCount += $this->deletePattern('products:list:*');
        
        // Delete specific product detail cache if ID provided
        if ($productId !== null) {
            if ($this->delete(self::productDetailKey($productId))) {
                $deletedCount++;
            }
        }
        
        error_log("[CacheService] Invalidated {$deletedCount} product cache keys");
        return $deletedCount;
    }

    // Invalidate category caches
    public function invalidateCategoryCaches(): int
    {
        $deletedCount = 0;
        
        if ($this->delete(self::categoriesKey())) {
            $deletedCount++;
        }
        
        // Also invalidate product lists since they may be filtered by category
        $deletedCount += $this->deletePattern('products:list:*');
        
        error_log("[CacheService] Invalidated {$deletedCount} category cache keys");
        return $deletedCount;
    }

    // Destructor to close Redis connection
    public function __destruct()
    {
        if ($this->redis !== null) {
            try {
                $this->redis->close();
            } catch (Exception $e) {
                // Ignore errors on close
            }
        }
    }
}
