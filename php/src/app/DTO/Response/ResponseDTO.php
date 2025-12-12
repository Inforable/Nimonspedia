<?php

namespace DTO\Response;

use Base\DTO;

abstract class ResponseDTO extends DTO
{
    // Convert DTO to JSON
    public function toJson(): string {
        return json_encode($this->toArray());
    }
}
