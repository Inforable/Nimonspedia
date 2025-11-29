<?php

namespace Exception;

use Exception;

class DatabaseException extends Exception
{
    protected $code = 500;

    private ?string $query = null;
    private array $bindings = [];

    // Ctor
    public function __construct(string $message, ?string $query = null, array $bindings = [], Exception $previous = null) {
        $this->query = $query;
        $this->bindings = $bindings;

        parent::__construct($message, 500, $previous);
    }

    // Get Query
    public function getQuery(): ?string {
        return $this->query;
    }

    // Get Bindings
    public function getBindings(): array {
        return $this->bindings;
    }

    // Get detailed message including query and bindings
    public function getDetailedMessage(): string {
        $message = $this->getMessage();
        
        if ($this->query) {
            $message .= "\nQuery: " . $this->query;
        }
        
        if (!empty($this->bindings)) {
            $message .= "\nBindings: " . json_encode($this->bindings);
        }

        return $message;
    }
}
