<?php

namespace DTO\Response;

use DTO\BaseDTO;

abstract class ResponseDTO extends BaseDTO
{
    // Convert DTO to JSON
    public function toJson(): string {
        return json_encode($this->toArray());
    }
}
