<?php

namespace Base;

abstract class DTO
{
    // Convert DTO ke array
    public function toArray(): array {
        $reflection = new \ReflectionClass($this);
        $properties = $reflection->getProperties(\ReflectionProperty::IS_PUBLIC);
        
        $result = [];
        foreach ($properties as $property) {
            $result[$property->getName()] = $property->getValue($this);
        }
        
        return $result;
    }

    // Create DTO dari array
    public static function fromArray(array $data): static {
        $reflection = new \ReflectionClass(static::class);
        $constructor = $reflection->getConstructor();
        
        if (!$constructor) {
            return new static();
        }
        
        $params = $constructor->getParameters();
        $args = [];
        
        foreach ($params as $param) {
            $name = $param->getName();
            $args[] = $data[$name] ?? ($param->isDefaultValueAvailable() ? $param->getDefaultValue() : null);
        }
        
        return new static(...$args);
    }

    // Validate DTO data
    public function validate(): array {
        return []; // Return array of error messages
    }

    // Check if DTO is valid
    public function isValid(): bool {
        return empty($this->validate());
    }
}