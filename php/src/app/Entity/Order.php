<?php

namespace Entity;

use Base\Entity;

class Order extends Entity
{
    // Status constants
    const STATUS_WAITING_APPROVAL = OrderStatus::WAITING_APPROVAL;
    const STATUS_APPROVED = OrderStatus::APPROVED;
    const STATUS_REJECTED = OrderStatus::REJECTED;
    const STATUS_ON_DELIVERY = OrderStatus::ON_DELIVERY;
    const STATUS_RECEIVED = OrderStatus::RECEIVED;

    protected array $fillable = [
        'order_id',
        'buyer_id',
        'store_id',
        'total_price',
        'shipping_address',
        'status',
        'created_at',
        'updated_at'
    ];
    
    protected array $hidden = [];

    // Get primary key field name
    protected function getPrimaryKey(): string {
        return 'order_id';
    }

    // Get order ID
    public function getId(): ?int {
        return $this->order_id;
    }

    // Get buyer ID
    public function getBuyerId(): ?int {
        return $this->buyer_id;
    }

    // Get store ID
    public function getStoreId(): ?int {
        return $this->store_id;
    }

    // Get total price
    public function getTotalPrice(): float {
        return (float)($this->total_price ?? 0);
    }

    // Get status
    public function getStatus(): ?string {
        return $this->status;
    }

    // Set status
    public function setStatus(string $status): void {
        $this->status = $status;
    }

    // Set confirmed_at
    public function setConfirmedAt(string $timestamp): void {
        $this->confirmed_at = $timestamp;
    }

    // Set delivery_time
    public function setDeliveryTime(string $timestamp): void {
        $this->delivery_time = $timestamp;
    }

    // Set received_at
    public function setReceivedAt(string $timestamp): void {
        $this->received_at = $timestamp;
    }

    // Get shipping address
    public function getShippingAddress(): ?string {
        return $this->shipping_address;
    }

    // Check apakah order masih waiting approval
    public function isWaitingApproval(): bool {
        return $this->status === self::STATUS_WAITING_APPROVAL;
    }

    // Check apakah order sudah approved
    public function isApproved(): bool {
        return $this->status === self::STATUS_APPROVED;
    }

    // Check apakah order rejected
    public function isRejected(): bool {
        return $this->status === self::STATUS_REJECTED;
    }

    // Set status ke approved
    public function approve(): void {
        $this->status = self::STATUS_APPROVED;
    }

    // Set status ke rejected
    public function reject(): void {
        $this->status = self::STATUS_REJECTED;
    }

    // Get status description
    public function getStatusDescription(): string {
        return OrderStatus::getDescription($this->status);
    }

    // Check if can transition to new status
    public function canTransitionTo(string $newStatus): bool {
        return OrderStatus::canTransition($this->status, $newStatus);
    }

    // Get possible next statuses
    public function getPossibleNextStatuses(): array {
        return OrderStatus::getNextStatuses($this->status);
    }

    // Check if current status is final
    public function isFinalStatus(): bool {
        return OrderStatus::isFinalStatus($this->status);
    }
}
