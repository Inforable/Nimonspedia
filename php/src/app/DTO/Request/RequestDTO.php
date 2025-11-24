<?php

namespace DTO\Request;

use Base\DTO;

abstract class RequestDTO extends DTO
{
    // Sanitize input data
    protected function sanitize(string $value) {
        return htmlspecialchars(trim($value), ENT_QUOTES, 'UTF-8');
    }

    // Sanitize array of values
    protected function sanitizeArray(array $values) {
        return array_map(fn($v) => $this->sanitize($v), $values);
    }
}