<?php

namespace Exception;

use Exception;

/**
 * Not Found Exception
 * 
 * Thrown when a requested resource is not found
 * HTTP Status: 404
 */
class NotFoundException extends Exception
{
    protected $code = 404;

    // Ctor
    public function __construct(string $message = "Resource not found", int $code = 404, Exception $previous = null) {
        parent::__construct($message, $code, $previous);
    }
}