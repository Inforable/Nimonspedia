<?php

namespace Core;

use Core\Container; // Impor Container
use Exception;      // Impor Exception bawaan

/**
 * Class Router
 * Menggunakan Dependency Injection (DI) murni (bukan Singleton).
 * Menggunakan pencarian rute yang efisien (O(1) untuk rute statis).
 * Mengikuti prinsip DRY (Don't Repeat Yourself).
 */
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
    private $lastRoute; // Untuk method chaining middleware

    /**
     * Constructor (PUBLIC)
     * Menerima DI Container agar bisa membuat Controller & Middleware.
     */
    public function __construct(Container $container) {
        $this->container = $container;
    }

    // --- Pendaftaran Rute (Best Practice: DRY) ---

    /**
     * Method private untuk MENYENTRALKAN logika pendaftaran rute.
     * Menyimpan rute dalam array yang di-key berdasarkan URI untuk pencarian O(1).
     */
    private function addRoute($method, $uri, $handler) {
        $uri = $this->normalizePath($uri); // Normalisasi path
        
        $this->routes[$method][$uri] = [
            'handler' => $handler,
            'middlewares' => []
        ];
        
        // Simpan referensi rute terakhir untuk ->middleware() chaining
        $this->lastRoute = &$this->routes[$method][$uri]; 
        return $this;
    }

    // Method publik sekarang bersih dan hanya mendelegasikan (DRY)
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

    /**
     * Menambahkan middleware ke rute terakhir (Best Practice: Chaining)
     */
    public function middleware($middlewares) {
        if (!is_array($middlewares)) {
            $middlewares = [$middlewares];
        }
        $this->lastRoute['middlewares'] = array_merge($this->lastRoute['middlewares'], $middlewares);
        return $this;
    }

    // --- Logika Dispatch (Best Practice: Efisien) ---

    public function dispatch() {
        $requestMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $requestUri = $this->getRequestPath();

        // 1. Cari rute yang cocok (menggunakan method findRoute yang efisien)
        $routeData = $this->findRoute($requestMethod, $requestUri);

        if ($routeData) {
            $route = $routeData['route']; // Array (handler, middlewares)
            $params = $routeData['params']; // Parameter (misal: {id})

            $_GET = array_merge($_GET, $params); // Tambahkan parameter URL ke $_GET

            // 2. Siapkan middleware pipeline
            $pipeline = $this->runMiddlewares($route['middlewares'], $route['handler']);
            
            // 3. Jalankan pipeline
            $pipelineResult = $pipeline(); // <-- Ini sekarang memanggil $next()

            if ($pipelineResult === false) {
                 return; // Middleware menghentikan request
            }
            
            // 4. Jalankan handler (Controller)
            $this->handleRequest($route['handler']);
            return;
        }

        $this->handleNotFound();
    }

    /**
     * Method findRoute yang EFISIEN (O(1) dulu, baru O(n))
     */
    private function findRoute($requestMethod, $requestUri) {
        // 1. Coba pencarian RUTE STATIS (Sangat Cepat O(1))
        if (isset($this->routes[$requestMethod][$requestUri])) {
            return [
                'route' => $this->routes[$requestMethod][$requestUri],
                'params' => []
            ];
        }

        // 2. Jika statis gagal, baru coba RUTE DINAMIS (Regex)
        foreach ($this->routes[$requestMethod] as $uri => $route) {
            // Hanya jalankan regex jika URI mengandung '{'
            if (strpos($uri, '{') !== false) {
                $pattern = $this->convertUriToRegex($uri);
                
                if (preg_match($pattern, $requestUri, $matches)) {
                    array_shift($matches); 
                    // Ambil key bernama dari regex
                    $namedParams = array_filter($matches, 'is_string', ARRAY_FILTER_USE_KEY);
                    return [
                        'route' => $route,
                        'params' => $namedParams // Hanya kembalikan parameter bernama
                    ];
                }
            }
        }

        // 3. Tidak ditemukan
        return null;
    }

    // --- Helper Methods ---

    // konversi URI pattern ke regex (sudah benar)
    private function convertUriToRegex($uri) {
        $uri = trim($uri, '/');
        // ubah {param} menjadi named capture group (?<param>[^/]+)
        $pattern = preg_replace('/\{([a-zA-Z0-9_]+)\}/', '(?P<$1>[^/]+)', $uri);
        return '#^' . $pattern . '$#';
    }

    // dapatkan request path (sudah benar)
    private function getRequestPath() {
        $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        return $this->normalizePath($path);
    }

    // normalisasi path (FIXED: mengembalikan '/' untuk root)
    private function normalizePath($path) {
        $path = trim($path, '/');
        return $path === '' ? '/' : $path; // <-- Diperbaiki
    }

    // jalankan middlewares
    private function runMiddlewares($middlewares, $handler) {
        // $coreLogic (Handler) adalah tujuan akhir
        $coreLogic = function() use ($handler) {
            return true; // Memberitahu pipeline untuk melanjutkan ke handler
        };

        // Buat pipeline berlapis (onion model)
        $next = $coreLogic;
        foreach (array_reverse($middlewares) as $middleware) {
            $next = $this->createMiddlewareLayer($middleware, $next);
        }

        // --- KOREKSI KRITIS ---
        // KEMBALIKAN FUNGSI PIPELINE-NYA ($next), JANGAN JALANKAN ($next())
        return $next;
    }

    // buat layer middleware (sudah benar)
    private function createMiddlewareLayer($middlewareName, $next) {
        return function() use ($middlewareName, $next) {
            // (Logika parsing middleware, get dari container, dan pemanggilan)
            // ... (Kode ini sudah benar) ...
            
            $parts = explode(':', $middlewareName);
            $middlewareKey = $parts[0];
            $params = array_slice($parts, 1);

            $middlewareInstance = $this->container->get('AuthMiddleware');
            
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

            if ($middlewareKey === 'rate-limit') {
                $middlewareHandler = $middlewareInstance->$handlerMethod(...$params);
                return $middlewareHandler($next);
            } else {
                return $middlewareInstance->$handlerMethod($next);
            }
        };
    }

    // handle request (sudah benar)
    private function handleRequest($handler) {
        if (is_callable($handler)) {
            call_user_func($handler);
            return;
        }

        if (is_string($handler)) {
            list($controllerName, $method) = explode('@', $handler);
            
            // Tambahkan namespace Controller\ jika belum ada
            if (strpos($controllerName, '\\') === false) {
                $controllerName = 'Controller\\' . $controllerName;
            }
            
            if ($this->container === null) throw new Exception("Container tidak tersedia.");
            
            try {
                $controller = $this->container->get($controllerName);
            } catch (Exception $e) {
                throw new Exception("Controller {$controllerName} tidak terdaftar di container. Error: {$e->getMessage()}");
            }
            
            if (!method_exists($controller, $method)) {
                throw new Exception("Method {$method} tidak ditemukan di {$controllerName}");
            }
            
            call_user_func([$controller, $method]);
            return;
        }
        throw new Exception('Handler tidak valid: ' . print_r($handler, true));
    }

    // handle 404 (sudah benar)
    private function handleNotFound() {
        http_response_code(404);
        echo "<h1>404 Not Found</h1>";
        echo "<p>Halaman yang Anda cari tidak ditemukan.</p>";
        exit;
    }
}