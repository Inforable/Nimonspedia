<?php

namespace Exception;

use Exception;

class InsufficientStockException extends Exception
{
    protected $code = 400;

    private int $productId;
    private int $requested;
    private int $available;

    // Ctor
    public function __construct(int $productId, int $requested, int $available, string $message = "", Exception $previous = null) {
        $this->productId = $productId;
        $this->requested = $requested;
        $this->available = $available;

        if (empty($message)) {
            $message = "Insufficient stock. Requested: {$requested}, Available: {$available}";
        }

        parent::__construct($message, 400, $previous);
    }

    // Get product ID
    public function getProductId(): int {
        return $this->productId;
    }

    // Get requested quantity
    public function getRequested(): int {
        return $this->requested;
    }

    // Get available quantity
    public function getAvailable(): int {
        return $this->available;
    }
}
