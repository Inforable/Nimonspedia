<?php

namespace App\Core;

use Exception;

class Container
{
    protected $bindings = [];
    protected $instances = [];

    /**
     * Bind depedency sebagai transient (dibuat baru tiap dipanggil)
     */
    public function bind($key, $callback)
    {
        $this->bindings[$key] = [
            'resolver' => $callback,
            'shared' => false
        ];
    }

    /**
     * Bind depedency sebagai singleton (dibuat sekali trus disimpan)
     */
    public function singleton($key, $callback)
    {
        $this->bindings[$key] = [
            'resolver' => $callback,
            'shared' => true
        ];
    }

    /**
     * Get instance dari dependency
     */
    public function get($key) 
    {
        // Cek apakah sudah ada instance
        if (isset($this->instances[$key])) {
            return $this->instances[$key];
        }

        // Cek apakah ada binding untuk key ini
        if (!isset($this->bindings[$key])) {
            throw new Exception("No binding found for key: {$key}");
        }

        // Ambil data binding
        $binding = $this->bindings[$key];
        $resolver = $binding['resolver'];
        $isShared = $binding['shared'];

        $object = $resolver($this);

        // Jika singleton, save ke array instances
        if ($isShared) {
            $this->instances[$key] = $object;
        }

        return $object;
    }

    /**
     * Cek apakah binding ada
     */
    public function has($key) 
    {
        return isset($this->bindings[$key]);
    }

    /**
     * Hapus binding
     */
    public function remove($key) 
    {
        unset($this->bindings[$key]);
        unset($this->instances[$key]);
    }

    /**
     * Reset container
     */
    public function clear() 
    {
        $this->bindings = [];
        $this->instances = [];
    }
}