<?php

// enable error reporting untuk development
// TODO: disable di production
error_reporting(E_ALL);
ini_set('display_errors', 1);

// start session
session_start();

// autoloader
require_once __DIR__ . '/../app/Core/Autoloader.php';
(new \Core\Autoloader())->register();

// buat container untuk dependency injection
$container = new \Core\Container();

// ============================================
// BINDING DATABASE
// ============================================
$container->set('Database', function() {
    try {
        // Muat konfigurasi dari file terpisah
        $config = require __DIR__ . '/../config/database.php';
        
        $dsn = "{$config['driver']}:host={$config['host']};port={$config['port']};dbname={$config['database']}";
        
        $pdo = new \PDO( // Gunakan PDO bawaan PHP
            $dsn,
            $config['username'],
            $config['password'],
            $config['options'] // Opsi PDO (ERRMODE_EXCEPTION, dll)
        );
        
        return $pdo;
    } catch (\PDOException $e) {
        // Tangani error koneksi database
        throw new \Exception('Database connection failed: ' . $e->getMessage());
    }
});

// ============================================
// BINDING SERVICES
// ============================================
$container->set('AuthService', function() {
    return new Service\AuthService();
});

$container->set('CSRFService', function() {
    return new Service\CSRFService();
});

$container->set('RateLimitService', function() {
    return new Service\RateLimitService();
});

$container->set('LoggerService', function() {
    return new Service\LoggerService();
});

$container->set('FileService', function() {
    return new Service\FileService();
});

// ============================================
// BINDING MODELS
// ============================================
$container->set('User', function($c) {
    return new Model\User($c->get('Database'));
});

$container->set('Store', function($c) {
    return new Model\Store($c->get('Database'));
});

$container->set('Product', function($c) {
    return new Model\Product($c->get('Database'));
});

$container->set('Category', function($c) {
    return new Model\Category($c->get('Database'));
});

$container->set('Order', function($c) {
    return new Model\Order($c->get('Database'));
});

// ============================================
// BINDING VALIDATORS
// ============================================
$container->set('UserValidator', function($c) {
    return new Validator\UserValidator($c->get('User'));
});

// ============================================
// BINDING MIDDLEWARE
// ============================================
$container->set('AuthMiddleware', function($c) {
    return new Middleware\AuthMiddleware(
        $c->get('AuthService'),
        $c->get('CSRFService'),
        $c->get('RateLimitService')
    );
});

// ============================================
// BINDING CONTROLLERS
// ============================================

// auth controller dengan store model untuk auto-create toko
$container->set('Controller\AuthController', function($c) {
    return new Controller\AuthController(
        $c->get('User'),
        $c->get('AuthService'),
        $c->get('UserValidator'),
        $c->get('CSRFService'),
        $c->get('LoggerService'),
        $c->get('Store'),
        $c->get('FileService')
    );
});

// store controller
$container->set('Controller\StoreController', function($c) {
    return new Controller\StoreController(
        $c->get('Store'),
        $c->get('User'),
        $c->get('Order')
    );
});

// product controller
$container->set('Controller\ProductController', function($c) {
    return new Controller\ProductController(
        $c->get('Product'),
        $c->get('Category'),
        $c->get('Store')
    );
});

// product discovery controller
$container->set('Controller\ProductDiscoveryController', function($c) {
    return new Controller\ProductDiscoveryController(
        $c->get('Product'),
        $c->get('Category'),
        $c->get('AuthService')
    );
});

// seller order controller
$container->set('Controller\SellerOrderController', function($c) {
    return new Controller\SellerOrderController(
        $c->get('Order'),
        $c->get('Store'),
        $c->get('AuthService')
    );
});

// alias untuk backward compatibility
$container->set('SellerOrderController', function($c) {
    return $c->get('Controller\SellerOrderController');
});

// ============================================
// BINDING ROUTER
// ============================================
$router = new \Core\Router($container);

// ============================================
// LOAD ROUTE DEFINITIONS
// ============================================

// cek apakah web.php ada (auth routes)
require_once __DIR__ . '/../route/web.php';

// ============================================
// DISPATCH ROUTER
// ============================================
$router->dispatch();