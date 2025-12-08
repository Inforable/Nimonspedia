<?php

namespace Service;

use Repository\UserRepository;
use Repository\StoreRepository;
use Service\FileService;
use Entity\User;
use Entity\Store;
use Exception;
use Exception\DatabaseException;
use Exception\NotFoundException;

class AuthService
{
    private UserRepository $userRepo;
    private StoreRepository $storeRepo;
    private FileService $fileService;

    // Ctor
    public function __construct(
        UserRepository $userRepo,
        StoreRepository $storeRepo,
        FileService $fileService
    ) {
        $this->userRepo = $userRepo;
        $this->storeRepo = $storeRepo;
        $this->fileService = $fileService;
    }

    // Save user data to session
    public function loginUser($user) {
        // Support both array dan Entity
        if ($user instanceof User) {
            $userData = $user->toArray();
        } else {
            $userData = $user;
        }
        
        $_SESSION['user_id'] = $userData['user_id'];
        $_SESSION['user_email'] = $userData['email'];
        $_SESSION['user_name'] = $userData['name'];
        $_SESSION['user_role'] = $userData['role'];
        $_SESSION['user_balance'] = $userData['balance'] ?? 0;
        $_SESSION['user_address'] = $userData['address'] ?? '';
        $_SESSION['logged_in'] = true;

        session_regenerate_id(true);
    }

    // Logout user from session
    public function logoutUser() {
        session_unset();
        session_destroy();
    }

    // check if user is logged in
    public function isLoggedIn() {
        return isset($_SESSION['logged_in']) && $_SESSION['logged_in'] === true;
    }

    // get current user id
    public function getCurrentUserId() {
        return $_SESSION['user_id'] ?? null;
    }

    // get current user data
    public function getCurrentUser() {
        if (!$this->isLoggedIn()) {
            return null;
        }

        return [
            'user_id' => $_SESSION['user_id'],
            'email' => $_SESSION['user_email'],
            'name' => $_SESSION['user_name'],
            'role' => $_SESSION['user_role'],
            'balance' => $_SESSION['user_balance'] ?? 0,
            'address' => $_SESSION['user_address'] ?? ''
        ];
    }

    // Register user baru (buyer atau seller dengan store)
    public function registerUser(array $userData, ?array $fileData = null) {
        error_log("=== REGISTER USER START ===");
        error_log("Role: " . ($userData['role'] ?? 'unknown'));

        $logoPath = null;

        // Upload logo jika role seller
        if ($userData['role'] === 'SELLER' && $fileData && $fileData['error'] === UPLOAD_ERR_OK) {
            error_log("Uploading logo for seller...");
            $logoPath = $this->fileService->upload($fileData, 'logos');
            error_log("Logo uploaded: " . $logoPath);
        }

        // Buat user baru via repository
        error_log("Creating user...");
        $newUser = $this->userRepo->createUser($userData);
        if (!$newUser) {
            error_log("ERROR: Failed to create user");
            throw new DatabaseException('Failed to create user account.');
        }
        error_log("User created successfully. User ID: " . $newUser->getId());

        // Jika seller, buat store baru
        if ($newUser->isSeller()) {
            error_log("User is SELLER, creating store...");
            error_log("Store name: " . ($userData['store_name'] ?? 'not provided'));

            $storeEntity = new Store([
                'user_id' => $newUser->getId(),
                'store_name' => $userData['store_name'],
                'store_description' => $userData['store_description'],
                'store_logo_path' => $logoPath
            ]);

            error_log("Calling storeRepo->create()...");
            $createdStore = $this->storeRepo->create($storeEntity);

            if (!$createdStore) {
                error_log("ERROR: Failed to create store, rolling back user...");
                // Rollback: delete user jika gagal buat store
                $this->userRepo->delete($newUser->getId());
                throw new DatabaseException('Failed to create store for seller account.');
            }
            error_log("Store created successfully. Store ID: " . $createdStore->getId());
        }

        // Login user baru
        error_log("Logging in new user...");
        $this->loginUser($newUser);
        error_log("=== REGISTER USER END ===");

        return $newUser->toArray();
    }

    // Update user session data
    public function updateUserSession($data) {
        if (isset($data['name'])) {
            $_SESSION['user_name'] = $data['name'];
        }
        if (isset($data['balance'])) {
            $_SESSION['user_balance'] = $data['balance'];
        }
        if (isset($data['address'])) {
            $_SESSION['user_address'] = $data['address'];
        }
    }

    // Check if current user is seller
    public function isSeller() {
        return $this->isLoggedIn() && ($_SESSION['user_role'] ?? '') === 'SELLER';
    }

    // Check if current user is buyer
    public function isBuyer() {
        return $this->isLoggedIn() && ($_SESSION['user_role'] ?? '') === 'BUYER';
    }

    // Set flash message
    public function setFlashMessage($type, $message) {
        $_SESSION['flash_' . $type] = $message;
    }

    // get flash message
    public function getFlashMessage($type) {
        $key = 'flash_' . $type;
        $message = $_SESSION[$key] ?? null;
        if (isset($_SESSION[$key])) {
            unset($_SESSION[$key]);
        }
        return $message;
    }

    // check if current user can access resource
    public function canAccessResource($resourceUserId) {
        if (!$this->isLoggedIn()) {
            return false;
        }

        $currentUserId = $this->getCurrentUserId();
        return ($currentUserId == $resourceUserId) || $this->isSeller();
    }

    // Generate JWT token for current session user
    public function generateJWTToken() {
        if (!$this->isLoggedIn()) {
            return null;
        }

        $jwtSecret = getenv('JWT_SECRET') ?: 'your_jwt_secret_here_change_this_in_production';

        $payload = [
            'user_id' => $_SESSION['user_id'],
            'email' => $_SESSION['user_email'],
            'name' => $_SESSION['user_name'],
            'role' => $_SESSION['user_role'],
            'balance' => $_SESSION['user_balance'] ?? 0,
            'address' => $_SESSION['user_address'] ?? '',
            'iat' => time(),
            'exp' => time() + (86400 * 7) // 7 days
        ];

        return \Helper\JWTHelper::generateToken($payload, $jwtSecret);
    }
}