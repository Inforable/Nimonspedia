<?php

namespace Validator;

use Repository\StoreRepository;
use Exception\ValidationException;

class StoreValidator
{
    private StoreRepository $storeRepo;

    // Ctor
    public function __construct(StoreRepository $storeRepo) {
        $this->storeRepo = $storeRepo;
    }

    // Validasi data toko
    public function validateUpdate(array $data, ?array $fileData, ?int $currentStoreId = null): bool {
        $errors = [];

        if (isset($data['store_name']) && strlen($data['store_name']) > 100) {
            $errors['store_name'] = 'Nama toko tidak boleh lebih dari 100 karakter.';
        }

        if (!empty($data['store_name'])) {
            $existing = $this->storeRepo->where(['store_name' => $data['store_name']]);
            if (!empty($existing) && $existing[0]->store_id != $currentStoreId) {
                $errors['store_name'] = 'Nama toko ini sudah digunakan.';
            }
        }

        if ($fileData && $fileData['error'] === UPLOAD_ERR_OK) {
            // Validate MIME type
            $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
            $fileMimeType = mime_content_type($fileData['tmp_name']);
            
            if (!in_array($fileMimeType, $allowedTypes)) {
                $errors['store_logo'] = 'Format file tidak valid. Hanya JPG, PNG, atau WEBP.';
            }
            
            // Validate file size (max 2MB)
            $maxSize = 2 * 1024 * 1024;
            if ($fileData['size'] > $maxSize) {
                $errors['store_logo'] = 'Ukuran logo maksimal 2MB.';
            }
        } elseif ($fileData && $fileData['error'] !== UPLOAD_ERR_NO_FILE) {
            $errors['store_logo'] = 'Terjadi error saat mengupload logo. Silakan coba lagi.';
        }

        if (!empty($errors)) {
            throw new ValidationException('Validasi toko gagal', $errors);
        }
        return true;
    }
}