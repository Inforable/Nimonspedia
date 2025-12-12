import Auction from '../model/auction.js';

class AuctionRepository {
    static async findByIdWithLock(client, auctionId) {
        const query = "SELECT * FROM auctions WHERE auction_id = $1 FOR UPDATE";
        const result = await client.query(query, [auctionId]);
        return result.rows[0] ? new Auction(result.rows[0]) : null;
    }

    static async findByIdWithDetails(client, auctionId) {
        const query = `
            SELECT 
                a.*,
                p.product_name,
                p.main_image_path as product_image,
                p.description as product_description,
                s.store_name,
                s.store_id,
                s.user_id as seller_id,
                COUNT(DISTINCT ab.bidder_id) as total_bids
            FROM auctions a
            LEFT JOIN products p ON a.product_id = p.product_id
            LEFT JOIN stores s ON p.store_id = s.store_id
            LEFT JOIN auction_bids ab ON a.auction_id = ab.auction_id
            WHERE a.auction_id = $1
            GROUP BY a.auction_id, p.product_name, p.main_image_path, p.description, s.store_name, s.store_id, s.user_id
        `;
        const result = await client.query(query, [auctionId]);
        
        if (result.rows.length === 0) return null;
        
        const row = result.rows[0];
        console.log('🔍 Raw DB row:', row); // Debug log
        console.log('📝 Product description from DB:', row.product_description); // Debug log
        
        return {
            ...new Auction(row).toJSON(),
            productName: row.product_name,
            productImage: row.product_image,
            description: row.product_description,
            storeName: row.store_name,
            storeId: row.store_id,
            sellerId: row.seller_id,
            totalBids: parseInt(row.total_bids) || 0
        };
    }

    static async updateState(client, auctionId, newPrice, winnerId, newEndTime) {
        const query = `
            UPDATE auctions 
            SET current_price = $1, 
                winner_id = $2, 
                end_time = $3
            WHERE auction_id = $4
            RETURNING *
        `;
        const result = await client.query(query, [newPrice, winnerId, newEndTime, auctionId]);
        return new Auction(result.rows[0]);
    }

    static async create(client, { product_id, starting_price, current_price, min_increment, quantity, start_time, end_time }) {
        const query = `
            INSERT INTO auctions 
            (product_id, starting_price, current_price, min_increment, quantity, start_time, end_time, status) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'scheduled') 
            RETURNING *
        `;
        const values = [product_id, starting_price, current_price, min_increment, quantity, start_time, end_time];
        const result = await client.query(query, values);
        return new Auction(result.rows[0]);
    }

    static async findAllByStatusPaginated(client, status, limit, offset, search = '') {
        let query = `
            SELECT 
                a.*,
                p.product_name,
                p.main_image_path as product_image,
                s.store_name,
                COUNT(DISTINCT ab.bidder_id) as total_bids
            FROM auctions a
            LEFT JOIN products p ON a.product_id = p.product_id
            LEFT JOIN stores s ON p.store_id = s.store_id
            LEFT JOIN auction_bids ab ON a.auction_id = ab.auction_id
            WHERE a.status = $1
        `;
        
        const params = [status];
        
        if (search) {
            params.push(`%${search}%`);
            query += ` AND (LOWER(p.product_name) LIKE LOWER($${params.length}) OR LOWER(s.store_name) LIKE LOWER($${params.length}))`;
        }

        const limitIndex = params.length + 1;
        const offsetIndex = params.length + 2;
        
        query += `
            GROUP BY a.auction_id, p.product_name, p.main_image_path, s.store_name
            ORDER BY a.created_at DESC 
            LIMIT $${limitIndex} OFFSET $${offsetIndex}
        `;
        
        params.push(limit, offset);
        
        const result = await client.query(query, params);
        return result.rows.map(row => ({
            ...new Auction(row).toJSON(),
            productName: row.product_name,
            productImage: row.product_image,
            storeName: row.store_name,
            totalBids: parseInt(row.total_bids) || 0
        }));
    }

    static async countByStatus(client, status, search = '') {
        let query = `
            SELECT COUNT(DISTINCT a.auction_id) as total
            FROM auctions a
            LEFT JOIN products p ON a.product_id = p.product_id
            LEFT JOIN stores s ON p.store_id = s.store_id
            WHERE a.status = $1
        `;
        
        const params = [status];
        
        if (search) {
            query += ` AND (LOWER(p.product_name) LIKE LOWER($2) OR LOWER(s.store_name) LIKE LOWER($2))`;
            params.push(`%${search}%`);
        }
        
        const result = await client.query(query, params);
        return parseInt(result.rows[0].total) || 0;
    }

    static async closeAuction(client, auctionId, winnerId) {
        const query = `
            UPDATE auctions
            SET status = 'ended', 
                winner_id = $2
            WHERE auction_id = $1 
            RETURNING *
        `;
        const result = await client.query(query, [auctionId, winnerId]); 
        return new Auction(result.rows[0]);
    }

    static async cancelAuction(client, auctionId) {
        const query = `
            UPDATE auctions
            SET status = 'cancelled'
            WHERE auction_id = $1 
            RETURNING *
        `;
        const result = await client.query(query, [auctionId]); 
        return new Auction(result.rows[0]);
    }

    static async findExpiredActive(client) {
        const query = `
            SELECT * FROM auctions 
            WHERE status = 'active' 
            AND end_time <= NOW()
        `;
        const result = await client.query(query);
        return result.rows; 
    }

    static async findOverlappingAuctions(client, storeId, startTime, endTime, excludeAuctionId = null) {
        let query = `
            SELECT a.auction_id, a.start_time, a.end_time, a.status, p.product_name
            FROM auctions a
            JOIN products p ON a.product_id = p.product_id
            WHERE p.store_id = $1
            AND a.status IN ('active', 'scheduled')
            AND (
                (a.start_time < $3 AND a.end_time > $2)
                OR (a.start_time >= $2 AND a.start_time < $3)
                OR (a.end_time > $2 AND a.end_time <= $3)
            )
        `;
        
        const params = [storeId, startTime, endTime];
        
        if (excludeAuctionId) {
            params.push(excludeAuctionId);
            query += ` AND a.auction_id != $4`;
        }
        
        const result = await client.query(query, params);
        return result.rows;
    }
}

export default AuctionRepository;