<?php

namespace Exception;

use Exception;

/**
 * Forbidden Exception
 * 
 * Thrown when user doesn't have permission to access resource
 * HTTP Status: 403
 */
class ForbiddenException extends Exception
{
    protected $code = 403;

    // Ctor
    public function __construct(string $message = "Access forbidden", int $code = 403, Exception $previous = null) {
        parent::__construct($message, $code, $previous);
    }
}
