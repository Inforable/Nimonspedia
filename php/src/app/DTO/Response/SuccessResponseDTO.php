<?php

namespace DTO\Response;

class SuccessResponseDTO extends ResponseDTO
{
    public readonly bool $success;
    public readonly string $message;
    public readonly mixed $data;

    // Ctor
    public function __construct(
        string $message,
        mixed $data = null
    ) {
        $this->success = true;
        $this->message = $message;
        $this->data = $data;
    }
}
