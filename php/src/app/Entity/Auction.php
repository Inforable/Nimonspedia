<?php

namespace Entity;

use Base\Entity;

class Auction extends Entity
{
    protected int $auction_id;
    protected int $product_id;
    protected int $starting_price;
    protected int $current_price;
    protected int $min_increment;
    protected int $quantity;
    protected string $start_time;
    protected ?string $end_time;
    protected string $status; // scheduled, active, ended, cancelled
    protected ?int $winner_id;
    protected string $created_at;

    // Getters
    public function getAuctionId(): int {
        return $this->auction_id;
    }

    public function getProductId(): int {
        return $this->product_id;
    }

    public function getStartingPrice(): int {
        return $this->starting_price;
    }

    public function getCurrentPrice(): int {
        return $this->current_price;
    }

    public function getMinIncrement(): int {
        return $this->min_increment;
    }

    public function getQuantity(): int {
        return $this->quantity;
    }

    public function getStartTime(): string {
        return $this->start_time;
    }

    public function getEndTime(): ?string {
        return $this->end_time;
    }

    public function getStatus(): string {
        return $this->status;
    }

    public function getWinnerId(): ?int {
        return $this->winner_id;
    }

    public function getCreatedAt(): string {
        return $this->created_at;
    }

    // Setters
    public function setCurrentPrice(int $price): void {
        $this->current_price = $price;
    }

    public function setStatus(string $status): void {
        $this->status = $status;
    }

    public function setWinnerId(?int $winnerId): void {
        $this->winner_id = $winnerId;
    }

    public function setEndTime(?string $endTime): void {
        $this->end_time = $endTime;
    }

    // Helper methods
    public function isActive(): bool {
        return $this->status === 'active';
    }

    public function isScheduled(): bool {
        return $this->status === 'scheduled';
    }

    public function isEnded(): bool {
        return $this->status === 'ended';
    }

    public function isCancelled(): bool {
        return $this->status === 'cancelled';
    }

    public function hasWinner(): bool {
        return $this->winner_id !== null;
    }
}
