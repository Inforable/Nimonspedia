<?php

// Login Form
$router->get('/login', 'AuthController@loginForm')
       ->middleware('guest');

// Submit Login Form
$router->post('/login', 'AuthController@login')
       ->middleware(['guest', 'csrf']);

// Register Form
$router->get('/register', 'AuthController@registerForm')
       ->middleware('guest');

// Submit Register Form
$router->post('/register', 'AuthController@register')
       ->middleware(['guest', 'csrf']);

// Logout 
$router->post('/logout', 'AuthController@logout')
       ->middleware(['auth', 'csrf']);

// Home Page (Untuk Buyer/Guest ke home(product discovery), untuk Seller ke dashboard)
$router->get('/dashboard', 'AuthController@dashboard')
       ->middleware('auth');

// Profile Page
$router->get('/profile', 'AuthController@profile')
       ->middleware('auth');

// Submit Profile Update
$router->post('/profile/update', 'AuthController@updateProfile')
       ->middleware(['auth', 'csrf']);

// Change Password Page
$router->get('/profile/password', 'AuthController@passwordForm')
       ->middleware('auth');

// Submit Change Password
$router->post('/profile/change-password', 'AuthController@changePassword')
       ->middleware(['auth', 'csrf']);

// Home / Product Discovery Page
$router->get('/', 'ProductDiscoveryController@index');

// =================================================================
// ROUTES UNTUK SELLER & PUBLIC (BAGIAN DANEN)
// =================================================================
// file ini berisi routes untuk:
// - Seller Dashboard & Management
// - Product Discovery (Home/Public)
// - Store Management
// 
// auth routes (login, register, logout) ada di route/web.php
// =================================================================
// file ini di require setelah web.php

// ============================================
// PUBLIC API ROUTES
// ============================================

// ============================================
// SELLER ROUTES (khusus seller yang sudah login)
// ============================================

// halaman dashboard seller
$router->get('/seller/dashboard', 'StoreController@dashboard')
       ->middleware(['auth', 'seller']);

// halaman product management seller
$router->get('/seller/products', 'ProductController@index')
       ->middleware(['auth', 'seller']);

// api untuk mendapatkan produk seller dengan filter
$router->get('/api/seller/products', 'ProductController@getSellerProducts')
       ->middleware(['auth', 'seller']);

// halaman add product
$router->get('/seller/products/add', 'ProductController@create')
       ->middleware(['auth', 'seller']);

// api untuk menyimpan produk baru
$router->post('/api/seller/products', 'ProductController@store')
       ->middleware(['auth', 'seller', 'csrf']);

// halaman edit product
$router->get('/seller/products/edit', 'ProductController@edit')
       ->middleware(['auth', 'seller']);

// api untuk update produk
$router->post('/api/seller/products/update', 'ProductController@update')
       ->middleware(['auth', 'seller', 'csrf']);

// api untuk delete produk
$router->delete('/api/seller/products', 'ProductController@delete')
       ->middleware(['auth', 'seller', 'csrf']);

// api untuk membuat toko (saat registrasi seller pertama kali)
$router->post('/api/stores', 'StoreController@create')
       ->middleware(['auth', 'seller', 'csrf']);

// api untuk update informasi toko seller
$router->patch('/api/my-store', 'StoreController@update')
       ->middleware(['auth', 'seller', 'csrf']);

// api untuk mendapatkan data toko seller
$router->get('/api/my-store', 'StoreController@getMyStore')
       ->middleware(['auth', 'seller']);

// api untuk statistik dashboard seller
$router->get('/api/seller/store/stats', 'StoreController@getStats')
       ->middleware(['auth', 'seller']);

// halaman kelola pesanan seller
$router->get('/seller/orders', 'SellerOrderController@index')
       ->middleware(['auth', 'seller']);

// api untuk mendapatkan pesanan seller dengan filter
$router->get('/api/seller/orders', 'SellerOrderController@getSellerOrders')
       ->middleware(['auth', 'seller']);

// api untuk mendapatkan detail pesanan
$router->get('/api/seller/orders/detail', 'SellerOrderController@getOrderDetail')
       ->middleware(['auth', 'seller']);

// api untuk update status pesanan
$router->post('/api/seller/orders/update-status', 'SellerOrderController@updateOrderStatus')
       ->middleware(['auth', 'seller', 'csrf']);

// ============================================
// PUBLIC ROUTES (dapat diakses siapa saja)
// ============================================

// halaman home / product discovery
$router->get('/', 'ProductDiscoveryController@index');

// api untuk mendapatkan produk untuk discovery
$router->get('/api/products', 'ProductDiscoveryController@getProducts');

// halaman detail produk
$router->get('/product', 'ProductDiscoveryController@detail');

// halaman detail store / toko
$router->get('/store', 'ProductDiscoveryController@storeDetail');

# Helper 
// API untuk mendapatkan CSRF token
$router->get('/api/csrf-token', 'AuthController@getCsrfToken');

// clear session untuk debugging
// TODO: hapus di production
$router->get('/clear-session', 'AuthController@clearSession');

<?php

// Product Discovery
$router->get('/', function() {
    echo "<h1>Selamat Datang di Nimonspedia!</h1> Halaman Product Discovery."; // Todo buat halaman home/product discovery
});

// Login Form
$router->get('/login', 'AuthController@loginForm')->middleware('guest');

// Submit Login Form
$router->post('/login', 'AuthController@login')->middleware(['guest', 'csrf']);

// Register Form
$router->get('/register', 'AuthController@registerForm')->middleware('guest');

// Submit Register Form
$router->post('/register', 'AuthController@register')->middleware(['guest', 'csrf']);

// Logout
$router->post('/logout', 'AuthController@logout')->middleware(['auth', 'csrf']);

// Entry Point for User after Login
$router->get('/dashboard', 'AuthController@dashboard')->middleware('auth');

// Profile Page
$router->get('/profile', 'AuthController@profile')->middleware('auth');

// Seller Dashboard
$router->get('/seller/dashboard', function() {
    echo "<h1>Dashboard Seller</h1>";
})->middleware(['auth', 'seller']);

// Product Management Routes 
$router->get('/seller/products', 'ProductController@index');
$router->get('/seller/products/add', 'ProductController@addForm');
$router->post('/seller/products/add', 'ProductController@add');
$router->get('/seller/products/edit/{id}', 'ProductController@edit');
$router->post('/seller/products/update/{id}', 'ProductController@update');
$router->post('/seller/products/delete/{id}', 'ProductController@delete');

// Order Management Routes for Seller 
$router->get('/seller/orders', 'OrderController@sellerOrders');
$router->get('/seller/orders/detail', 'OrderController@getOrderDetail');
$router->post('/seller/orders/approve', 'OrderController@approveOrder');
$router->post('/seller/orders/reject', 'OrderController@rejectOrder');
$router->post('/seller/orders/set-delivery', 'OrderController@setDelivery');


//  Cart Management Routes
$router->get('/cart', 'CartItemController@index'); 
$router->post('/cart/add', 'CartItemController@addToCart'); 
$router->post('/cart/update/{id}', 'CartItemController@updateQuantity'); 
$router->post('/cart/increase/{id}', 'CartItemController@addQuantity'); 
$router->post('/cart/decrease/{id}', 'CartItemController@reduceQuantity'); 
$router->post('/cart/remove/{id}', 'CartItemController@removeFromCart'); 
$router->get('/cart/count', 'CartItemController@cartItemCount'); 

// Checkout Routes
$router->get('/checkout', 'CheckoutController@index');
$router->post('/checkout/process', 'CheckoutController@process');

// Order History Routes (Buyer)
$router->get('/orders', 'OrderHistoryController@index');
$router->post('/orders/confirm/{id}', 'OrderHistoryController@confirm');

// Debugging
$router->get('/clear-session', 'AuthController@clearSession');