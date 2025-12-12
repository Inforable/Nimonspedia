<?php

namespace Exception;

use Exception;

class InsufficientBalanceException extends Exception
{
    protected $code = 400;

    private float $required;
    private float $available;

    // Ctor
    public function __construct(float $required, float $available, string $message = "", Exception $previous = null) {
        $this->required = $required;
        $this->available = $available;

        if (empty($message)) {
            $message = "Insufficient balance. Required: Rp " . number_format($required, 0, ',', '.') 
                     . ", Available: Rp " . number_format($available, 0, ',', '.');
        }

        parent::__construct($message, 400, $previous);
    }

    // Get required balance
    public function getRequired(): float {
        return $this->required;
    }

    // Get available balance
    public function getAvailable(): float {
        return $this->available;
    }
}
