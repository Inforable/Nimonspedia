<?php

namespace Exception;

use Exception;

/**
 * Unauthorized Exception
 * 
 * Thrown when user is not authenticated
 * HTTP Status: 401
 */
class UnauthorizedException extends Exception
{
    protected $code = 401;

    // Ctor
    public function __construct(string $message = "Unauthorized access", int $code = 401, Exception $previous = null) {
        parent::__construct($message, $code, $previous);
    }
}