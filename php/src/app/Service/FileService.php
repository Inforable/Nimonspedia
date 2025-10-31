<?php

namespace Service;

use Exception;

class FileService
{
    // Ctor
    public function construct() {
    }
    
    public function upload(array $fileData, string $subDir) {
        // tentukan direktori upload
        $uploadDir = __DIR__ . '/../../public/uploads/' . $subDir . '/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        // Buat nama file unik
        $extension = pathinfo($fileData['name'], PATHINFO_EXTENSION);
        $fileName = 'file_' . uniqid() . '_' . time() . '.' . $extension;
        $targetPath = $uploadDir . $fileName;

        // Pindahin file
        if (!move_uploaded_file($fileData['tmp_name'], $targetPath)) {
            throw new Exception('Gagal menyimpan file yang diunggah.');
        }

        return $fileName;
    }
}