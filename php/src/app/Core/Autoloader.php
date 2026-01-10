<?php

namespace App\Core;

class Autoloader
{
    public static function register()
    {
        spl_autoload_register([__CLASS__, 'loadClass']);
    }

    public static function loadClass($className)
    {
        $prefix = 'App\\';

        // Base directory
        $base_dir = __DIR__ . '/../';

        // Cek apakah class menggunakan prefix yang sesuai
        $len = strlen($prefix);
        if (strncmp($prefix, $className, $len) !== 0) {
            return;
        }

        // Buang prefix
        $relative_class = substr($className, $len);

        // Arrange path file
        $file = $base_dir . str_replace('\\', '/', $relative_class) . '.php';

        if (file_exists($file)) {
            require $file;
        }
    }
}