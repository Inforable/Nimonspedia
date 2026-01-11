<?php

namespace App\Core;

class Request
{
    private array $post;
    private array $get;
    private array $files;
    private array $server;
    private array $jsonBody = [];

    /**
     * Constructor
     */
    public function __construct() 
    {
        $this->post = $_POST ?? [];
        $this->get = $_GET ?? [];
        $this->files = $_FILES ?? [];
        $this->server = $_SERVER ?? [];

        if ($this->isJsonContentType()) {
            $input = file_get_contents('php://input');
            $this->jsonBody = json_decode($input, true) ?? [];
        }
    }

    /**
     * Membersihkan URL dari query string
     */
    public function getPath(): string {
        $path = $this->server['REQUEST_URI'] ?? '/';
        $position = strpos($path, '?');
        if ($position !== false) {
            $path = substr($path, 0, $position);
        }
        return $path;
    }

    // Get POST data
    public function post(string $key = null, $default = null) {
        if ($key === null) {
            return $this->post;
        }
        
        return $this->post[$key] ?? $default;
    }

    // Get GET data
    public function get(string $key = null, $default = null) {
        if ($key === null) {
            return $this->get;
        }
        
        return $this->get[$key] ?? $default;
    }

    // Get FILES data
    public function files(string $key = null) {
        if ($key === null) {
            return $this->files;
        }
        
        return $this->files[$key] ?? null;
    }

    // Get SERVER data
    public function server(string $key = null, $default = null) {
        if ($key === null) {
            return $this->server;
        }
        
        return $this->server[$key] ?? $default;
    }

    // Check if request has specific key in POST
    public function has(string $key) {
        return isset($this->post[$key]);
    }

    // Check if request has specific file uploaded
    public function hasFile(string $key) {
        return isset($this->files[$key]) && $this->files[$key]['error'] === UPLOAD_ERR_OK;
    }

    // Get HTTP method
    public function method() {
        return $this->server('REQUEST_METHOD', 'GET');
    }

    // Check if request method is POST
    public function isPost() {
        return $this->method() === 'POST';
    }

    // Get all data from request
    public function all() {
        return array_merge($this->get, $this->post);
    }

    // Get only specific keys from request
    public function only(array $keys) {
        $result = [];
        $all = $this->all();
        
        foreach ($keys as $key) {
            if (isset($all[$key])) {
                $result[$key] = $all[$key];
            }
        }
        
        return $result;
    }

    // Get HTTP header
    public function getHeader(string $name, $default = null) {
        $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
        return $this->server($serverKey, $default);
    }

    // Get referer URL
    public function getReferer($default = '/') {
        return $this->server('HTTP_REFERER', $default);
    }

    // Check if request is AJAX
    public function isAjax(): bool {
        $header = $this->getHeader('X-Requested-With', '');
        return strtolower($header) === 'xmlhttprequest';
    }

    // Check if request expects JSON response
    public function expectsJson(): bool {
        $accept = $this->getHeader('Accept', '');
        return str_contains($accept, 'application/json');
    }
}