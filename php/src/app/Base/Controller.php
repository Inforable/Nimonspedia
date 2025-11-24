<?php

namespace Base;

use Exception;
use DTO\Response\SuccessResponseDTO;
use DTO\Response\ErrorResponseDTO;

class Controller
{
    protected $data = [];

    // Return success JSON response
    protected function jsonSuccess(string $message, mixed $data = null, int $statusCode = 200): void {
        http_response_code($statusCode);
        header('Content-Type: application/json');
        
        $response = new SuccessResponseDTO($message, $data);
        echo $response->toJson();
        exit;
    }

    // Return error JSON response
    protected function jsonError(string $message, array $errors = [], int $statusCode = 400): void {
        http_response_code($statusCode);
        header('Content-Type: application/json');
        
        $response = new ErrorResponseDTO($message, $statusCode, $errors);
        echo $response->toJson();
        exit;
    }

    // Return validation error response
    protected function jsonValidationError(string $message, array $errors, int $statusCode = 422): void {
        $this->jsonError($message, $errors, $statusCode);
    }

    // Return not found response
    protected function jsonNotFound(string $message = "Resource not found"): void {
        $this->jsonError($message, [], 404);
    }

    // Return unauthorized response
    protected function jsonUnauthorized(string $message = "Unauthorized"): void {
        $this->jsonError($message, [], 401);
    }

    // Return forbidden response
    protected function jsonForbidden(string $message = "Forbidden"): void {
        $this->jsonError($message, [], 403);
    }

    // Return server error response
    protected function jsonServerError(string $message = "Internal server error"): void {
        $this->jsonError($message, [], 500);
    }

    // Set Data for View
    protected function set($key, $value = null): void {
        if (is_array($key)) {
            $this->data = array_merge($this->data, $key);
        } else {
            $this->data[$key] = $value;
        }
    }

    // Render view template
    protected function view($template, $data = []): void {
        $viewData = array_merge($this->data, $data);
        
        extract($viewData);
        
        $templatePath = $this->getTemplatePath($template);
        
        if (file_exists($templatePath)) {
            ob_start();
            include $templatePath;
            $content = ob_get_clean();
            echo $content;
        } else {
            throw new Exception("View template not found: {$template}");
        }
    }

    // Get Template Path
    private function getTemplatePath($template): string {
        $viewPath = dirname(__DIR__) . '/View';
        
        if (!pathinfo($template, PATHINFO_EXTENSION)) {
            $template .= '.php';
        }
        
        return $viewPath . '/' . $template;
    }

    // Redirect to URL
    protected function redirect($url, $status = 302): void {
        http_response_code($status);
        header("Location: {$url}");
        exit;
    }
}