<?php

namespace Validator;

use Repository\UserRepository;
use Exception\ValidationException;
use Exception;

class UserValidator
{
    private UserRepository $userRepo;

    // Ctor
    public function __construct(UserRepository $userRepo) {
        $this->userRepo = $userRepo;
    }

    // Validate Login Data
    public function validateLogin($data) {
        // Basic validation sudah di LoginDTO
        return true;
    }

    // Validate Registration Data
    public function validateRegistration($data, ?array $fileData) {
        $errors = [];

        // Business Rule: Check if email already exists (database check)
        if (!empty($data['email'])) {
            $existingUser = $this->userRepo->findByEmail($data['email']);
            if ($existingUser) {
                $errors['email'] = 'Email is already registered';
            }
        }

        // Business Rule: File upload validation for seller
        if (isset($data['role']) && $data['role'] === 'SELLER') {
            if ($fileData && $fileData['error'] === UPLOAD_ERR_OK) {
                // Validate MIME type
                $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
                $fileMimeType = mime_content_type($fileData['tmp_name']);
                
                if (!in_array($fileMimeType, $allowedTypes)) {
                    $errors['store_logo'] = 'Invalid store logo format. Allowed formats: JPG, PNG, WEBP.';
                }
                
                // Validate file size (max 2MB)
                $maxSize = 2 * 1024 * 1024;
                if ($fileData['size'] > $maxSize) {
                    $errors['store_logo'] = 'Store logo size must not exceed 2MB.';
                }
            } elseif ($fileData && $fileData['error'] !== UPLOAD_ERR_NO_FILE) {
                $errors['store_logo'] = 'Error uploading store logo. Please try again.';
            }
        }

        if (!empty($errors)) {
            throw new ValidationException('Registration validation failed', $errors);
        }

        return true;
    }

    // Validate Profile Update Data
    public function validateProfileUpdate($data) {
        $errors = [];

        // Name is required
        if (empty(trim($data['name'] ?? ''))) {
            $errors['name'] = 'Name is required';
        }

        // Address is required
        if (empty(trim($data['address'] ?? ''))) {
            $errors['address'] = 'Address is required';
        }

        if (!empty($errors)) {
            throw new ValidationException('Profile update validation failed', $errors);
        }

        return true;
    }

    // Validate Password Change Data
    public function validateChangePassword($data, $userId) {
        $errors = [];

        // Required field validation
        if (empty($data['current_password'])) {
            $errors['current_password'] = 'Current password is required';
        }
        if (empty($data['new_password'])) {
            $errors['new_password'] = 'New password is required';
        }
        if (empty($data['new_password_confirm'])) {
            $errors['new_password_confirm'] = 'New password confirmation is required';
        }

        // Business Rule: Verify current password (database check)
        if (empty($errors['current_password'])) {
            $user = $this->userRepo->findByEmailWithPassword(
                $this->userRepo->find($userId)->email
            );
            
            if (!$user || !$this->userRepo->verifyPassword($data['current_password'], $user['password'])) {
                $errors['current_password'] = 'Current password is incorrect';
            }
        }

        // Password confirmation match
        if (($data['new_password'] ?? '') !== ($data['new_password_confirm'] ?? '')) {
            $errors['new_password_confirm'] = 'New password confirmation does not match';
        }

        // Password strength validation
        if (!empty($data['new_password'])) {
            $passwordErrors = $this->validatePassword($data['new_password']);
            if (!empty($passwordErrors)) {
                $errors['new_password'] = implode('. ', $passwordErrors);
            }
        }

        if (!empty($errors)) {
            throw new ValidationException('Change password validation failed', $errors);
        }

        return true;
    }

    public function validatePassword($password) {
        $errors = [];
        
        // Length check
        if (strlen($password) < 8) {
            $errors[] = 'Password must be at least 8 characters long';
        }
        
        // Uppercase letter check
        if (!preg_match('/[A-Z]/', $password)) {
            $errors[] = 'Password must contain at least one uppercase letter (A-Z)';
        }
        
        // Lowercase letter check
        if (!preg_match('/[a-z]/', $password)) {
            $errors[] = 'Password must contain at least one lowercase letter (a-z)';
        }
        
        // Number check
        if (!preg_match('/[0-9]/', $password)) {
            $errors[] = 'Password must contain at least one number (0-9)';
        }
        
        // Special character check
        if (!preg_match('/[!@#$%^&*()_+\-=\[\]{};\':"\\|,.<>\/?]/', $password)) {
            $errors[] = 'Password must contain at least one special character (!@#$%^&* etc.)';
        }
        
        return $errors;
    }
}