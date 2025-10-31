<?php

namespace Core;

use Core/Container;
use Exception;

class Router
{
    private $routes = [
        'GET' => [],
        'POST' => [],
        'PUT' => [],
        'PATCH' => [],
        'DELETE' => []
    ];
    private $container;
    private $lastRoute;

    // constructor menerima container untuk dependency injection
    public function __construct(Container $container) {
        $this->container = $container;
    }

    // menambahkan rute baru
    private function addRoute($method, $uri, $handler) {
        $uri = $this->normalizePath($uri);
        $this->routes[$method][$uri] = [
            'handler' => $handler,
            'middlewares' => []
        ];
        
        $this->lastRoute = &$this->routes[$method][$uri]; 
        return $this;
    }

    public function get($uri, $handler) {
        return $this->addRoute('GET', $uri, $handler);
    }

    public function post($uri, $handler) {
        return $this->addRoute('POST', $uri, $handler);
    }

    public function put($uri, $handler) {
        return $this->addRoute('PUT', $uri, $handler);
    }

    public function patch($uri, $handler) {
        return $this->addRoute('PATCH', $uri, $handler);
    }

    public function delete($uri, $handler) {
        return $this->addRoute('DELETE', $uri, $handler);
    }

    // tambahkan middleware ke route terakhir yang didefinisikan
    public function middleware($middlewares) {
        if (!is_array($middlewares)) {
            $middlewares = [$middlewares];
        }
        // $this->lastRoute adalah referensi (&) ke rute di $this->routes
        $this->lastRoute['middlewares'] = array_merge($this->lastRoute['middlewares'], $middlewares);
        return $this;
    }

    // dispatch request ke handler yang sesuai
    public function dispatch() {
        $requestMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $requestUri = $this->getRequestPath();

        $routeData = $this->findRoute($requestMethod, $requestUri);

        if ($routeData) {
            $route = $routeData['route']; // Array (handler, middlewares)
            $params = $routeData['params']; // Parameter

            $_GET = array_merge($_GET, $params); 

            // Jalankan middleware 
            $pipeline = $this->runMiddlewares($route['middlewares'], $route['handler']);
            $pipelineResult = $pipeline();

            if ($pipelineResult === false) {
                 return;
            }
            
            // Jalankan handler
            $this->handleRequest($route['handler']);
            return;
        }

        $this->handleNotFound();
    }

    private function findRoute($requestMethod, $requestUri) {
        if (isset($this->routes[$requestMethod][$requestUri])) {
            return [
                'route' => $this->routes[$requestMethod][$requestUri],
                'params' => []
            ];
        }

        foreach ($this->routes[$requestMethod] as $uri => $route) {
            if (strpos($uri, '{') !== false) {
                $pattern = $this->convertUriToRegex($uri);
                
                if (preg_match($pattern, $requestUri, $matches)) {
                    array_shift($matches); 
                    return [
                        'route' => $route,
                        'params' => $matches
                    ];
                }
            }
        }
        return null;
    }

    // konversi URI pattern ke regex
    private function convertUriToRegex($uri) {
        $uri = trim($uri, '/');
        // ubah {param} menjadi named capture group
        $pattern = preg_replace('/\{([a-zA-Z0-9_]+)\}/', '(?P<$1>[^/]+)', $uri);
        return '#^' . $pattern . '$#';
    }

    // dapatkan request path
    private function getRequestPath() {
        $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        return $this->normalizePath($path);
    }

    // normalisasi path
    private function normalizePath($path) {
        $path = trim($path, '/');
        return $path === '' ? '' : $path;
    }

    // jalankan middlewares
    private function runMiddlewares($middlewares, $handler) {
        // buat middleware pipeline
        $next = function() use ($handler) {
            return true; // lanjutkan ke handler
        };

        // jalankan middleware dari belakang
        foreach (array_reverse($middlewares) as $middleware) {
            $next = $this->createMiddlewareLayer($middleware, $next);
        }

        // eksekusi pipeline
        return $next();
    }

    // buat layer middleware
    private function createMiddlewareLayer($middlewareName, $next) {
        return function() use ($middlewareName, $next) {
            // pisahkan nama middleware dan parameter
            $parts = explode(':', $middlewareName);
            $middlewareKey = $parts[0];
            $params = array_slice($parts, 1);

            // dapatkan middleware instance dari container
            if ($this->container === null) {
                throw new Exception('Container tidak tersedia untuk middleware');
            }

            $middlewareInstance = $this->container->get('AuthMiddleware');
            
            // mapping nama middleware ke method
            $middlewareMap = [
                'auth' => 'handleAuth',
                'guest' => 'handleGuest',
                'seller' => 'handleSeller',
                'buyer' => 'handleBuyer',
                'csrf' => 'handleCSRF',
                'rate-limit' => 'handleRateLimit',
                'security-headers' => 'handleSecurityHeaders'
            ];
            
            $handlerMethod = $middlewareMap[$middlewareKey] ?? null;
            
            if ($handlerMethod === null || !method_exists($middlewareInstance, $handlerMethod)) {
                throw new Exception("Middleware handler {$middlewareKey} tidak ditemukan");
            }

            // jalankan middleware dengan parameter jika ada
            if ($middlewareKey === 'rate-limit') {
                // rate-limit mengembalikan closure
                $middlewareHandler = $middlewareInstance->$handlerMethod(...$params);
                return $middlewareHandler($next);
            } else {
                // middleware lain langsung menerima $next
                return $middlewareInstance->$handlerMethod($next);
            }
        };
    }

    // handle request dengan controller dan method
    private function handleRequest($handler) {
        if (is_callable($handler)) {
            // handler adalah closure/function
            call_user_func($handler);
            return;
        }

        if (is_string($handler)) {
            // handler adalah string "Controller@method"
            list($controllerName, $method) = explode('@', $handler);
            
            // tambahkan namespace jika belum ada
            if (strpos($controllerName, '\\') === false) {
                $controllerName = 'Controller\\' . $controllerName;
            }
            
            // WAJIB gunakan container untuk dependency injection
            if ($this->container === null) {
                throw new Exception("Container tidak tersedia. Controller {$controllerName} membutuhkan dependency injection.");
            }
            
            // dapatkan controller instance dari container
            try {
                $controller = $this->container->get($controllerName);
            } catch (Exception $e) {
                // error jika controller tidak terdaftar di container
                throw new Exception("Controller {$controllerName} tidak terdaftar di container. Error: {$e->getMessage()}");
            }
            
            // panggil method
            if (!method_exists($controller, $method)) {
                throw new Exception("Method {$method} tidak ditemukan di {$controllerName}");
            }
            
            call_user_func([$controller, $method]);
            return;
        }

        throw new Exception('Handler tidak valid: ' . print_r($handler, true));
    }

    // handle 404 not found
    private function handleNotFound() {
        http_response_code(404);
        // TODO: buat halaman khusus 404
        echo "<h1>404 Not Found</h1>";
        echo "<p>Halaman yang Anda cari tidak ditemukan.</p>";
        exit;
    }

    // debug: tampilkan semua route
    public function debugRoutes() {
        echo "<h2>Registered Routes:</h2>";
        echo "<pre>";
        foreach ($this->routes as $route) {
            echo "{$route['method']} {$route['uri']}";
            if (!empty($route['middlewares'])) {
                echo " [" . implode(', ', $route['middlewares']) . "]";
            }
            echo "\n";
        }
        echo "</pre>";
    }
}