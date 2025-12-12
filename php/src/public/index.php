<?php

// autoloader
require_once __DIR__ . '/../app/Core/Autoloader.php';
(new \Core\Autoloader())->register();

// Setup database connection for session handler
try {
    $config = require __DIR__ . '/../config/database.php';

    $dsn = "{$config['driver']}:host={$config['host']};port={$config['port']};dbname={$config['database']}";

    $sessionPdo = new \PDO(
        $dsn,
        $config['username'],
        $config['password'],
        $config['options']
    );

    // Register database session handler
    // DISABLED: Using Redis session handler from php.ini instead
    // $sessionHandler = new \Core\DatabaseSessionHandler($sessionPdo);
    // session_set_save_handler($sessionHandler, true);
} catch (\PDOException $e) {
    // Fallback to file-based sessions if database connection fails
    error_log('Database session handler failed, using file-based sessions: ' . $e->getMessage());
}

// start session
session_start();

// buat container untuk dependency injection
$container = new \Core\Container();

// Binding Database (PDO)
$container->set('Database', function() {
    try {
        $config = require __DIR__ . '/../config/database.php';
        
        $dsn = "{$config['driver']}:host={$config['host']};port={$config['port']};dbname={$config['database']}";
        
        $pdo = new \PDO(
            $dsn,
            $config['username'],
            $config['password'],
            $config['options']
        );
        
        return $pdo;
    } catch (\PDOException $e) {
        throw new \Exception('Database connection failed: ' . $e->getMessage());
    }
});

// Binding Repositories
$container->set('UserRepository', function($c) {
    return new Repository\UserRepository($c->get('Database'));
});

$container->set('StoreRepository', function($c) {
    return new Repository\StoreRepository($c->get('Database'));
});

$container->set('CacheService', function($c) {
    return new Service\CacheService();
});

$container->set('ProductRepository', function($c) {
    return new Repository\ProductRepository(
        $c->get('Database'),
        $c->get('CacheService')
    );
});

$container->set('CategoryRepository', function($c) {
    return new Repository\CategoryRepository($c->get('Database'));
});

$container->set('AuctionRepository', function($c) {
    return new Repository\AuctionRepository($c->get('Database'));
});

$container->set('CartItemRepository', function($c) {
    return new Repository\CartItemRepository($c->get('Database'));
});

$container->set('FeatureFlagRepository', function($c) {
    return new Repository\FeatureFlagRepository($c->get('Database'));
});

$container->set('OrderRepository', function($c) {
    return new Repository\OrderRepository($c->get('Database'));
});

$container->set('OrderItemRepository', function($c) {
    return new Repository\OrderItemRepository($c->get('Database'));
});

$container->set('NotificationPreferenceRepository', function($c) {
    return new Repository\NotificationPreferenceRepository($c->get('Database'));
});

// Binding Services
$container->set('AuthService', function($c) {
    return new Service\AuthService(
        $c->get('UserRepository'),
        $c->get('StoreRepository'),
        $c->get('FileService')
    );
});

$container->set('CartService', function($c) {
    return new Service\CartService(
        $c->get('CartItemRepository'),
        $c->get('ProductRepository')
    );
});

$container->set('NotificationService', function($c) {
    return new Service\NotificationService();
});

$container->set('OrderService', function($c) {
    return new Service\OrderService(
        $c->get('OrderRepository'),
        $c->get('OrderItemRepository'),
        $c->get('UserRepository'),
        $c->get('ProductRepository'),
        $c->get('CartService'),
        $c->get('NotificationService')
    );
});

$container->set('ProductService', function($c) {
    return new Service\ProductService(
        $c->get('ProductRepository'),
        $c->get('CategoryRepository'),
        $c->get('StoreRepository'),
        $c->get('OrderRepository'),
        $c->get('FileService'),
        $c->get('AdvancedSearchService'),
        $c->get('ProductValidator')
    );
});

$container->set('StoreService', function($c) {
    return new Service\StoreService(
        $c->get('StoreRepository'),
        $c->get('ProductRepository'),
        $c->get('OrderRepository')
    );
});

$container->set('CSRFService', function() {
    return new Service\CSRFService();
});

$container->set('Request', function() {
    return new Core\Request();
});

$container->set('RateLimitService', function() {
    return new Service\RateLimitService();
});

$container->set('LoggerService', function() {
    return new Service\LoggerService();
});

$container->set('FeatureFlagService', function($c) {
    return new Service\FeatureFlagService(
        $c->get('FeatureFlagRepository')
    );
});

$container->set('FileService', function() {
    return new Service\FileService();
});

$container->set('AdvancedSearchService', function($c) {
    return new Service\AdvancedSearchService($c->get('Database'));
});

$container->set('CSVExportService', function() {
    return new Service\CSVExportService();
});

// Binding Validators
$container->set('UserValidator', function($c) {
    return new Validator\UserValidator($c->get('UserRepository'));
});

$container->set('StoreValidator', function($c) {
    return new Validator\StoreValidator($c->get('StoreRepository'));
});

$container->set('ProductValidator', function($c) {
    return new Validator\ProductValidator();
});

// Binding Middleware
$container->set('AuthMiddleware', function($c) {
    return new Middleware\AuthMiddleware(
        $c->get('AuthService'),
        $c->get('CSRFService'),
        $c->get('RateLimitService'),
        $c->get('Request')
    );
});

$container->set('FeatureFlagMiddleware', function($c) {
    return new Middleware\FeatureFlagMiddleware(
        $c->get('FeatureFlagService'),
        $c->get('AuthService')
    );
});

$container->set('RequireFeatureMiddleware', function($c) {
    return new Middleware\RequireFeatureMiddleware(
        $c->get('FeatureFlagService'),
        $c->get('AuthService')
    );
});

// Binding Controllers
$container->set('Controller\AuthController', function($c) {
    return new Controller\AuthController(
        $c->get('UserRepository'),
        $c->get('StoreRepository'),
        $c->get('NotificationPreferenceRepository'),
        $c->get('AuthService'),
        $c->get('UserValidator'),
        $c->get('CSRFService'),
        $c->get('LoggerService'),
        $c->get('Request'),
        $c->get('CartService'),
        $c->get('FileService')
    );
});

$container->set('Controller\ProductDiscoveryController', function($c) {
    return new Controller\ProductDiscoveryController(
        $c->get('ProductRepository'),
        $c->get('CategoryRepository'),
        $c->get('AuctionRepository'),
        $c->get('AuthService'),
        $c->get('CSRFService'),
        $c->get('FeatureFlagMiddleware'),
        $c->get('Request'),
        $c->get('CacheService')
    );
});

$container->set('Controller\CartItemController', function($c) {
    return new \Controller\CartItemController(
        $c->get('AuthService'),
        $c->get('CartService'),
        $c->get('CSRFService'),
        $c->get('LoggerService'),
        $c->get('FeatureFlagMiddleware'),
        $c->get('Request')
    );
});

$container->set('Controller\CheckoutController', function($c) {
    return new Controller\CheckoutController(
        $c->get('AuthService'),
        $c->get('OrderService'),
        $c->get('CartService'),
        $c->get('CSRFService'),
        $c->get('LoggerService'),
        $c->get('FeatureFlagMiddleware'),
        $c->get('Request')
    );
});

$container->set('Controller\OrderController', function($c) {
    return new \Controller\OrderController(
        $c->get('OrderRepository'),
        $c->get('AuthService'),
        $c->get('OrderService'),
        $c->get('CSRFService'),
        $c->get('LoggerService'),
        $c->get('FeatureFlagMiddleware'),
        $c->get('Request')
    );
});

$container->set('Controller\StoreController', function($c) {
    return new \Controller\StoreController(
        $c->get('StoreRepository'),
        $c->get('ProductRepository'),
        $c->get('CategoryRepository'),
        $c->get('AuthService'),
        $c->get('CSRFService'),
        $c->get('StoreValidator'),
        $c->get('OrderRepository'),
        $c->get('FileService'),
        $c->get('LoggerService'),
        $c->get('StoreService'),
        $c->get('FeatureFlagMiddleware'),
        $c->get('Request')
    );
});

$container->set('Controller\ProductController', function($c) {
    return new \Controller\ProductController(
        $c->get('ProductRepository'),
        $c->get('CategoryRepository'),
        $c->get('StoreRepository'),
        $c->get('AuctionRepository'),
        $c->get('OrderRepository'),
        $c->get('AuthService'),
        $c->get('CSRFService'),
        $c->get('LoggerService'),
        $c->get('FileService'),
        $c->get('ProductValidator'),
        $c->get('AdvancedSearchService'),
        $c->get('CSVExportService'),
        $c->get('ProductService'),
        $c->get('FeatureFlagMiddleware'),
        $c->get('Request')
    );
});

$container->set('Controller\SellerOrderController', function($c) {
    return new \Controller\SellerOrderController(
        $c->get('OrderRepository'),
        $c->get('StoreRepository'),
        $c->get('AuthService'),
        $c->get('OrderService'),
        $c->get('CSRFService'),
        $c->get('LoggerService'),
        $c->get('CSVExportService'),
        $c->get('FeatureFlagMiddleware'),
        $c->get('Request')
    );
});

$container->set('Controller\BalanceController', function($c) {
    return new \Controller\BalanceController(
        $c->get('UserRepository'),
        $c->get('AuthService'),
        $c->get('LoggerService'),
        $c->get('CSRFService'),
        $c->get('Request')
    );
});

// Binding Router
$router = new \Core\Router($container);

// Load Routes
require_once __DIR__ . '/../route/web.php';

// Dispatch Request
$router->dispatch();