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

// Update Profile
$router->post('/profile/update', 'AuthController@updateProfile')->middleware(['auth', 'csrf']);

// Change Password Page
$router->get('/profile/password', 'AuthController@passwordForm')->middleware('auth');

// Change Password
$router->post('/profile/change-password', 'AuthController@changePassword')->middleware(['auth', 'csrf']);

// Seller Dashboard
$router->get('/seller/dashboard', function() {
    echo "<h1>Selamat Datang di Dashboard Seller!</h1>"; // Todo buat halaman dashboard seller
});

// Debugging
$router->get('/clear-session', 'AuthController@clearSession');