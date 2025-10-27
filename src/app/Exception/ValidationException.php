<?php

class ValidationException extends Exception
{
    private $errors;

    // Ctor
    public function __construct($message = "Validation failed", $errors = [], $code = 422, \Exception $previous = null) {
        parent::__construct($message, $code, $previous);
        $this->errors = $errors;
    }

    // Get Errors
    public function getErrors() {
        return $this->errors;
    }
}