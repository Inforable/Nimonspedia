import pool from '../config/database.js'; 
import AuctionBid from '../model/auctionBid.js';

class AuctionBidRepository {
    static async createBid(client, { auction_id, bidder_id, bid_amount }) {
        const query = `
            INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, bid_time) 
            VALUES ($1, $2, $3, NOW()) 
            RETURNING *
        `;
        const values = [auction_id, bidder_id, bid_amount];
        
        const result = await client.query(query, values);
        return new AuctionBid(result.rows[0]); 
    }

    static async findBidsByAuctionId(client, auctionId) {
        const query = `
            SELECT ab.*, u.name as bidder_name
            FROM auction_bids ab
            JOIN users u ON ab.bidder_id = u.user_id
            WHERE ab.auction_id = $1 
            ORDER BY ab.bid_amount DESC
        `;
        
        // Jika client tidak dikirim, fallback ke pool (opsional safety net)
        const db = client || pool; 
        const result = await db.query(query, [auctionId]);
        
        return result.rows.map(row => new AuctionBid(row)); 
    }   

    static async findHighestBidByAuctionId(client, auctionId) {
        const query = `
            SELECT ab.*, u.name as bidder_name
            FROM auction_bids ab
            JOIN users u ON ab.bidder_id = u.user_id
            WHERE ab.auction_id = $1 
            ORDER BY ab.bid_amount DESC 
            LIMIT 1
        `;
        
        const db = client || pool;
        const result = await db.query(query, [auctionId]);
        return result.rows[0] ? new AuctionBid(result.rows[0]) : null; 
    }
}

export default AuctionBidRepository;