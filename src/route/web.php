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