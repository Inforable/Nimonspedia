<?php

namespace Entity;

class OrderStatus
{
    // Order Status Constants
    const WAITING_APPROVAL = 'waiting_approval';
    const APPROVED = 'approved';
    const REJECTED = 'rejected';
    const ON_DELIVERY = 'on_delivery';
    const RECEIVED = 'received';

    // Validate if status is valid
    public static function isValid(string $status): bool {
        return in_array($status, self::getAll());
    }

    // Get all available statuses
    public static function getAll(): array {
        return [
            self::WAITING_APPROVAL,
            self::APPROVED,
            self::REJECTED,
            self::ON_DELIVERY,
            self::RECEIVED
        ];
    }

    // Get description for each status
    public static function getDescription(string $status): string {
        $descriptions = [
            self::WAITING_APPROVAL => 'Menunggu konfirmasi',
            self::APPROVED => 'Dikonfirmasi, dikemas',
            self::REJECTED => 'Ditolak oleh seller',
            self::ON_DELIVERY => 'Sedang dikirim',
            self::RECEIVED => 'Sudah sampai'
        ];

        return $descriptions[$status] ?? 'Status Tidak Dikenal';
    }

    // Check if transition from current status to new status is valid
    public static function canTransition(string $currentStatus, string $newStatus): bool {
        $validTransitions = [
            self::WAITING_APPROVAL => [self::APPROVED, self::REJECTED],
            self::APPROVED => [self::ON_DELIVERY],
            self::REJECTED => [],
            self::ON_DELIVERY => [self::RECEIVED],
            self::RECEIVED => []
        ];

        if (!isset($validTransitions[$currentStatus])) {
            return false;
        }

        return in_array($newStatus, $validTransitions[$currentStatus]);
    }

    // Get possible next statuses from current status
    public static function getNextStatuses(string $currentStatus): array {
        $validTransitions = [
            self::WAITING_APPROVAL => [self::APPROVED, self::REJECTED],
            self::APPROVED => [self::ON_DELIVERY],
            self::REJECTED => [],
            self::ON_DELIVERY => [self::RECEIVED],
            self::RECEIVED => []
        ];

        return $validTransitions[$currentStatus] ?? [];
    }

    // Check if status is final
    public static function isFinalStatus(string $status): bool {
        return in_array($status, [self::REJECTED, self::RECEIVED]);
    }
}
