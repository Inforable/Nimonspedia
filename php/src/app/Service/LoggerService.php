<?php

namespace Service;

class LoggerService
{
    private string $logFile;

    // Ctor
    public function __construct() {
        $this->logFile = dirname(__DIR__) . '/../logs/app.log';
        
        $logDir = dirname($this->logFile);
        if (!is_dir($logDir)) {
            mkdir($logDir, 0777, true);
        }
    }

    // Log error message
    public function logError(string $message, array $context = []): void {
        $this->log('ERROR', $message, $context);
    }

    // Log info message
    public function logInfo(string $message, array $context = []): void {
        $this->log('INFO', $message, $context);
    }

    // Generic log method
    private function log(string $level, string $message, array $context = []): void
    {
        $timestamp = date('Y-m-d H:i:s');
        $contextStr = !empty($context) ? ' ' . json_encode($context, JSON_UNESCAPED_SLASHES) : '';
        $logMessage = "[{$timestamp}] [{$level}]: {$message}{$contextStr}" . PHP_EOL;
        
        error_log($logMessage, 3, $this->logFile);

        // Rotate log if needed
        $this->rotateIfNeeded();
    }

    // Rotate log file if it exceeds size limit (2MB)
    private function rotateIfNeeded(): void {
        $maxSize = 2 * 1024 * 1024; // 2MB
        
        if (file_exists($this->logFile) && filesize($this->logFile) > $maxSize) {
            $backupFile = $this->logFile . '.' . date('Y-m-d-His');
            rename($this->logFile, $backupFile);
        }
    }

    // Get current log file path
    public function getLogFile(): string {
        return $this->logFile;
    }
}