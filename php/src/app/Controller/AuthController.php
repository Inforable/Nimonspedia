<?php

namespace Controller;

use Base\Controller;
use Repository\UserRepository;
use Repository\StoreRepository;
use Repository\NotificationPreferenceRepository;
use Service\AuthService;
use Service\CSRFService;
use Service\LoggerService;
use Service\FileService;
use Service\CartService;
use Validator\UserValidator;
use DTO\Request\LoginDTO;
use DTO\Request\RegisterUserDTO;
use Exception\ValidationException;
use Exception\UnauthorizedException;
use Core\Request;
use Exception;

class AuthController extends Controller
{
    private UserRepository $userRepo;
    private StoreRepository $storeRepo;
    private NotificationPreferenceRepository $notifRepo;
    private AuthService $authService;
    private UserValidator $validator;
    private CSRFService $csrfService;
    private LoggerService $logger;
    private FileService $fileService;
    private CartService $cartService;
    private Request $request;

    // Ctor
    public function __construct(
        UserRepository $userRepo,
        StoreRepository $storeRepo,
        NotificationPreferenceRepository $notifRepo,
        AuthService $authService,
        UserValidator $validator,
        CSRFService $csrfService,
        LoggerService $logger,
        Request $request,
        CartService $cartService,
        FileService $fileService
    ) {
        $this->userRepo = $userRepo;
        $this->storeRepo = $storeRepo;
        $this->notifRepo = $notifRepo;
        $this->authService = $authService;
        $this->validator = $validator;
        $this->csrfService = $csrfService;
        $this->logger = $logger;
        $this->request = $request;
        $this->cartService = $cartService;
        $this->fileService = $fileService;
    }
    
    // Menampilkan Halaman Form Login
    public function loginForm() {
        $errorMessage = $this->authService->getFlashMessage('error');
        $successMessage = $this->authService->getFlashMessage('success');
        $errors = $this->authService->getFlashMessage('errors') ?? [];
        $oldInput = $this->authService->getFlashMessage('old_input') ?? [];

        $this->view('auth/login', [
            '_token' => $this->csrfService->getToken(),
            'errorMessage' => $errorMessage, 
            'successMessage' => $successMessage,
            'errors' => $errors,
            'oldInput' => $oldInput
        ]);
    }

    // Memproses Data dari Form Login
    public function login() {
        $loginData = [
            'email' => $this->request->post('email', ''),
            'password' => $this->request->post('password', '')
        ];
        
        try {
            // Create DTO dari request data
            $loginDTO = new LoginDTO(
                email: $loginData['email'],
                password: $loginData['password']
            );

            // Validasi DTO
            $errors = $loginDTO->validate();
            if (!empty($errors)) {
                throw new ValidationException(implode(' ', $errors));
            }

            // Ambil User dengan password
            $userData = $this->userRepo->findByEmailWithPassword($loginDTO->email);

            // Verifikasi Password
            if (!$userData || !$this->userRepo->verifyPassword($loginDTO->password, $userData['password'])) {
                throw new UnauthorizedException('Invalid email or password.');
            }
            
            // Set Session
            $this->authService->loginUser($userData);

            // Redirect berdasarkan Role
            if ($userData['role'] === 'SELLER') {
                $this->redirect('/seller/dashboard');
            } else {
                $this->redirect('/');
            }

        } catch (ValidationException $e) {
            $this->authService->setFlashMessage('error', $e->getMessage());
            $this->authService->setFlashMessage('errors', $e->getErrors());
            $this->authService->setFlashMessage('old_input', $loginData);
            $this->redirect('/login');
        } catch (Exception $e) {
            // Write log error
            $this->logger->logError('Login failed', [
                'email' => $loginData['email'] ?? 'unknown',
                'error' => $e->getMessage(),
                'ip' => $this->request->server('REMOTE_ADDR', 'unknown')
            ]);
            $this->authService->setFlashMessage('error', $e->getMessage());
            $this->authService->setFlashMessage('old_input', $loginData);
            $this->redirect('/login');
        }
    }

    // Menampilkan Halaman Form Registrasi
    public function registerForm() {
        $errorMessage = $this->authService->getFlashMessage('error');
        $successMessage = $this->authService->getFlashMessage('success');
        $errors = $this->authService->getFlashMessage('errors') ?? [];
        $oldInput = $this->authService->getFlashMessage('old_input') ?? [];

        $this->view('auth/register', [
            '_token' => $this->csrfService->getToken(),
            'errorMessage' => $errorMessage,
            'successMessage' => $successMessage,
            'errors' => $errors,
            'oldInput' => $oldInput
        ]);
    }

    // Memproses Data dari Form Registrasi
    public function register() {
        try {
            // Ambil data file untuk validasi
            $fileData = $this->request->files('store_logo');

            // Validate password confirmation first
            $password = $this->request->post('password', '');
            $passwordConfirm = $this->request->post('password_confirm', '');

            if ($password !== $passwordConfirm) {
                throw new ValidationException('Password dan konfirmasi password tidak cocok.', ['password_confirm' => 'Password tidak cocok']);
            }

            // Create DTO dari request data
            $registerDTO = new RegisterUserDTO(
                email: $this->request->post('email', ''),
                password: $password,
                password_confirm: $passwordConfirm,
                name: $this->request->post('name', ''),
                role: $this->request->post('role', 'BUYER'),
                address: $this->request->post('address', ''),
                store_name: $this->request->post('store_name'),
                store_description: $this->request->post('store_description')
            );

            // Validasi DTO
            $errors = $registerDTO->validate();
            if (!empty($errors)) {
                throw new ValidationException(implode(' ', $errors), $errors);
            }

            // Validasi file (untuk seller)
            if ($registerDTO->role === 'SELLER') {
                $this->validator->validateRegistration($registerDTO->toArray(), $fileData);
            }
            
            // Buat user baru
            $newUser = $this->authService->registerUser($registerDTO->toArray(), $fileData);

            // Redirect berdasarkan role
            if ($newUser['role'] === 'SELLER') {
                $this->redirect('/seller/dashboard');
            } else {
                $this->redirect('/');
            }

        } catch (ValidationException $e) {
            $this->authService->setFlashMessage('error', $e->getMessage());
            $this->authService->setFlashMessage('errors', $e->getErrors());
            $this->authService->setFlashMessage('old_input', $registerDTO->toArray() ?? []);
            $this->redirect('/register');
        } catch (Exception $e) {
            // Write log error
            $this->logger->logError('Registration failed', [
                'email' => $registerDTO->email ?? 'unknown',
                'name' => $registerDTO->name ?? 'unknown',
                'error' => $e->getMessage(),
                'ip' => $this->request->server('REMOTE_ADDR', 'unknown')
            ]);
            $this->authService->setFlashMessage('error', 'Registration failed. Please try again.');
            $this->redirect('/register');
        }
    }

    // Menampilkan Halaman Dashboard
    public function dashboard() {
        $user = $this->authService->getCurrentUser();
        if ($user['role'] === 'SELLER') {
            $this->redirect('/seller/dashboard');
        } else {
            $this->redirect('/');
        }
    }

    // Menampilkan Profile Page
    public function profile() {
        $userId = $this->authService->getCurrentUserId();

        $userEntity = $this->userRepo->find($userId);

        if (!$userEntity) {
            $this->authService->logout();
            $this->redirect('/login');
        }
        
        $user = $userEntity->toArray();

        $successMessage = $this->authService->getFlashMessage('success');
        $errorMessage = $this->authService->getFlashMessage('error');
        $errors = $this->authService->getFlashMessage('errors') ?? [];
        $oldInput = $this->authService->getFlashMessage('old_input') ?? [];

        // Data untuk navbar buyer
        $cartCount = 0;
        if ($this->authService->isBuyer()) {
            $cartCount = $this->cartService->getCartItemCount($userId);
        }

        // Get notification preferences
        $notificationPreferences = $this->notifRepo->getUserPreferences($userId);

        $this->view('auth/profile', [
            'user' => $user,
            'currentUser' => $user,
            'cartCount' => $cartCount,
            '_token' => $this->csrfService->getToken(),
            'successMessage' => $successMessage,
            'errorMessage' => $errorMessage,
            'errors' => $errors,
            'oldInput' => $oldInput,
            'notificationPreferences' => $notificationPreferences
        ]);
    }

    // Menampilkan Password Form
    public function passwordForm() {
        $userId = $this->authService->getCurrentUserId();
        $userEntity = $this->userRepo->find($userId);

        if (!$userEntity) {
            $this->authService->logout();
            $this->redirect('/login');
        }
        
        $user = $userEntity->toArray();

        $successMessage = $this->authService->getFlashMessage('success');
        $errorMessage = $this->authService->getFlashMessage('error');
        $errors = $this->authService->getFlashMessage('errors') ?? [];

        // Data untuk navbar buyer
        $cartCount = 0;
        if ($this->authService->isBuyer()) {
            $cartCount = $this->cartService->getCartItemCount($userId);
        }

        $this->view('auth/password', [
            'currentUser' => $user,
            'cartCount' => $cartCount,
            '_token' => $this->csrfService->getToken(),
            'successMessage' => $successMessage,
            'errorMessage' => $errorMessage,
            'errors' => $errors
        ]);
    }

    // Update Profile
    public function updateProfile() {
        $data = [
            'name' => $this->request->post('name', ''),
            'address' => $this->request->post('address', '')
        ];
        $userId = $this->authService->getCurrentUserId();

        try {
            // Validasi
            $this->validator->validateProfileUpdate($data);

            // Get current user entity
            $user = $this->userRepo->find($userId);
            if (!$user) {
                throw new Exception('User not found');
            }

            // Update entity attributes
            $user->setName($data['name']);
            $user->setAddress($data['address']);

            // Update di Database menggunakan Repository
            $this->userRepo->update($user);

            // Update di Session
            $this->authService->updateUserSession($data);

            $this->authService->setFlashMessage('success', 'Profile updated successfully.');
            $this->redirect('/profile');
        } catch (ValidationException $e) {
            $this->authService->setFlashMessage('errors', $e->getErrors());
            $this->authService->setFlashMessage('old_input', $this->request->post());
            $this->redirect('/profile');
        } catch (Exception $e) {
            $this->logger->logError('Profile update failed', ['user_id' => $userId, 'error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'An error occurred while updating profile.');
            $this->redirect('/profile');
        }
    }

    // Change Password
    public function changePassword() {
        $data = [
            'current_password' => $this->request->post('current_password', ''),
            'new_password' => $this->request->post('new_password', ''),
            'new_password_confirm' => $this->request->post('new_password_confirm', '')
        ];
        $userId = $this->authService->getCurrentUserId();

        try {
            // Validasi
            $this->validator->validateChangePassword($data, $userId);

            // Get current user entity
            $user = $this->userRepo->find($userId);
            if (!$user) {
                throw new Exception('User not found');
            }
            // Update password
            $hashedPassword = password_hash($data['new_password'], PASSWORD_DEFAULT);
            $user->setPassword($hashedPassword);
            $this->userRepo->update($user);

            $this->authService->setFlashMessage('success', 'Password changed successfully.');
            $this->redirect('/profile/password');
        } catch (ValidationException $e) {
            $this->authService->setFlashMessage('errors', $e->getErrors());
            $this->redirect('/profile/password');
        } catch (Exception $e) {
            $this->logger->logError('Password change failed', ['user_id' => $userId, 'error' => $e->getMessage()]);
            $this->authService->setFlashMessage('error', 'An error occurred while changing password.');
            $this->redirect('/profile/password');
        }
    }

    // Logout User
    public function logout() {
        $this->authService->logoutUser();
        $this->authService->setFlashMessage('success', 'You have been logged out.');
        $this->redirect('/login');
    }

    // Get CSRF Token for AJAX requests
    public function getCsrfToken() {
        header('Content-Type: application/json');

        $token = $this->csrfService->getToken();

        echo json_encode([
            'success' => true,
            'data' => [
                'token' => $token
            ]
        ]);
        exit;
    }

    // Validate Session for Node.js Socket.IO
    public function validateSession() {
        header('Content-Type: application/json');
        
        if (!$this->authService->isLoggedIn()) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Not authenticated'
            ]);
            exit;
        }

        $userId = $this->authService->getCurrentUserId();
        $user = $this->userRepo->find($userId);

        if (!$user) {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'message' => 'User not found'
            ]);
            exit;
        }

        // Return user data (exclude sensitive fields)
        echo json_encode([
            'success' => true,
            'user' => [
                'user_id' => $_SESSION['user_id'] ?? null,
                'user_email' => $_SESSION['user_email'] ?? null,
                'user_name' => $_SESSION['user_name'] ?? null,
                'user_role' => $_SESSION['user_role'] ?? null,
                'user_balance' => $_SESSION['user_balance'] ?? 0
            ]
        ]);
        exit;
    }

    public function getCurrentUser() {
        header('Content-Type: application/json');
        
        // Check if user is logged in
        if (!isset($_SESSION['logged_in']) || !$_SESSION['logged_in']) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Not authenticated'
            ]);
            exit;
        }

        // Return user data from session
        echo json_encode([
            'success' => true,
            'data' => [
                'id' => $_SESSION['user_id'] ?? null,
                'email' => $_SESSION['user_email'] ?? null,
                'name' => $_SESSION['user_name'] ?? null,
                'role' => isset($_SESSION['user_role']) ? strtolower($_SESSION['user_role']) : null,
                'balance' => $_SESSION['user_balance'] ?? 0,
                'store_id' => $_SESSION['store_id'] ?? null
            ]
        ]);
        exit;
    }
}