<?php
namespace Validator;

use Exception\ValidationException;

class ProductValidator
{
    // Ctor
    public function __construct() {
    }

    // Validasi data produk
    public function validate(array $data, ?array $fileData, bool $isUpdate = false) {
        $errors = [];

        if (isset($data['product_name']) && strlen($data['product_name']) > 200) {
            $errors['product_name'] = 'Nama produk tidak boleh lebih dari 200 karakter.';
        }

        if (isset($data['description'])) {
            $cleanDescription = trim(strip_tags($data['description']));
            if (strlen($cleanDescription) > 1000) {
                $errors['description'] = 'Deskripsi tidak boleh lebih dari 1000 karakter.';
            }
        }

        if (isset($data['price']) && (int)$data['price'] < 1000) {
            $errors['price'] = 'Harga minimal adalah Rp 1.000.';
        }
        
        if (empty($data['category_ids']) || !is_array($data['category_ids'])) {
             $errors['category_ids'] = 'Pilih minimal satu kategori.';
        }

        if ($fileData && $fileData['error'] === UPLOAD_ERR_OK) {
            // Validate MIME Type
            $allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
            $fileMimeType = mime_content_type($fileData['tmp_name']);
            if (!in_array($fileMimeType, $allowedTypes)) {
                $errors['main_image'] = 'Format file tidak valid (JPG, PNG, WEBP).';
            }

            // Validate file size (max 2MB)
            $maxSize = 2 * 1024 * 1024;
            if ($fileData['size'] > $maxSize) {
                $errors['main_image'] = 'Ukuran file maksimal 2MB.';
            }
        } elseif (!$isUpdate && (empty($fileData) || $fileData['error'] !== UPLOAD_ERR_OK)) {
            $errors['main_image'] = 'Foto produk wajib diupload.';
        }
        
        if (!empty($errors)) {
            throw new ValidationException('Validasi produk gagal', $errors);
        }
        return true;
    }
}