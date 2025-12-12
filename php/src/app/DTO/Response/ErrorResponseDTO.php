<?php

namespace DTO\Response;

class ErrorResponseDTO extends ResponseDTO
{
    public readonly bool $success;
    public readonly string $message;
    public readonly array $errors;
    public readonly int $statusCode;

    // Ctor
    public function __construct(
        string $message,
        int $statusCode = 400,
        array $errors = []
    ) {
        $this->success = false;
        $this->message = $message;
        $this->statusCode = $statusCode;
        $this->errors = $errors;
    }
}
