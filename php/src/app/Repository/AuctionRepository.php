<?php

namespace Repository;

use Base\Repository;
use Repository\Interface\AuctionRepositoryInterface;
use PDO;
use Exception;

class AuctionRepository extends Repository implements AuctionRepositoryInterface
{
    protected string $table = 'auctions';
    protected string $primaryKey = 'auction_id';

    /**
     * Get active or scheduled auction for a product
     * @param int $productId
     * @return array|null
     */
    public function getActiveAuctionByProductId(int $productId): ?array {
        try {
            $sql = "SELECT 
                        a.auction_id,
                        a.product_id,
                        a.starting_price,
                        a.current_price,
                        a.min_increment,
                        a.quantity,
                        a.start_time,
                        a.end_time,
                        a.status,
                        a.winner_id,
                        a.created_at
                    FROM {$this->table} a
                    WHERE a.product_id = :product_id 
                    AND a.status IN ('scheduled', 'active')
                    ORDER BY a.created_at DESC
                    LIMIT 1";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['product_id' => $productId]);
            
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            return $result ?: null;
        } catch (Exception $e) {
            error_log('Error in AuctionRepository::getActiveAuctionByProductId: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Get auction by ID with product details
     * @param int $auctionId
     * @return array|null
     */
    public function getAuctionWithProduct(int $auctionId): ?array {
        try {
            $sql = "SELECT 
                        a.*,
                        p.product_name,
                        p.main_image_path,
                        p.description,
                        s.store_id,
                        s.store_name
                    FROM {$this->table} a
                    INNER JOIN products p ON a.product_id = p.product_id
                    INNER JOIN stores s ON p.store_id = s.store_id
                    WHERE a.auction_id = :auction_id";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['auction_id' => $auctionId]);
            
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            return $result ?: null;
        } catch (Exception $e) {
            error_log('Error in AuctionRepository::getAuctionWithProduct: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Check if product has any active auction
     * @param int $productId
     * @return bool
     */
    public function hasActiveAuction(int $productId): bool {
        try {
            $sql = "SELECT COUNT(*) as count 
                    FROM {$this->table} 
                    WHERE product_id = :product_id 
                    AND status IN ('scheduled', 'active')";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['product_id' => $productId]);
            
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            return isset($result['count']) && $result['count'] > 0;
        } catch (Exception $e) {
            error_log('Error in AuctionRepository::hasActiveAuction: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Get all auctions for a store
     * @param int $storeId
     * @param string|null $status
     * @return array
     */
    public function getAuctionsByStore(int $storeId, ?string $status = null): array {
        try {
            $sql = "SELECT 
                        a.*,
                        p.product_name,
                        p.main_image_path
                    FROM {$this->table} a
                    INNER JOIN products p ON a.product_id = p.product_id
                    WHERE p.store_id = :store_id";
            
            $params = ['store_id' => $storeId];
            
            if ($status) {
                $sql .= " AND a.status = :status";
                $params['status'] = $status;
            }
            
            $sql .= " ORDER BY a.created_at DESC";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            error_log('Error in AuctionRepository::getAuctionsByStore: ' . $e->getMessage());
            return [];
        }
    }

    /**
     * Get bid count for auction
     * @param int $auctionId
     * @return int
     */
    public function getBidCount(int $auctionId): int {
        try {
            $sql = "SELECT COUNT(*) as count FROM auction_bids WHERE auction_id = :auction_id";
            $stmt = $this->db->prepare($sql);
            $stmt->execute(['auction_id' => $auctionId]);
            
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            return isset($result['count']) ? (int)$result['count'] : 0;
        } catch (Exception $e) {
            error_log('Error in AuctionRepository::getBidCount: ' . $e->getMessage());
            return 0;
        }
    }
}
