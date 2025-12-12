import pool from '../config/database.js';
import Store from '../model/store.js';

class StoreRepository {
    // Cek detail toko (misal buat validasi owner)
    static async findById(storeId) {
        const query = `SELECT * FROM stores WHERE store_id = $1`;
        const result = await pool.query(query, [storeId]);
        return result.rows[0] ? new Store(result.rows[0]) : null;
    }

    // List toko untuk halaman "Mulai Chat"
    static async findAllWithChatStatus(buyerId, search = '', limit = 20) {
        let query = `
            SELECT
                s.store_id,
                s.store_name,
                s.store_logo_path,
                s.store_description,
                s.user_id,
                u.name as seller_name,
                EXISTS(
                    SELECT 1 FROM chat_rooms cr
                    WHERE cr.store_id = s.store_id AND cr.buyer_id = $1
                ) as has_chat
            FROM stores s
            JOIN users u ON s.user_id = u.user_id
            WHERE 1=1
        `;

        const params = [buyerId];

        if (search) {
            query += ` AND s.store_name ILIKE $2`;
            params.push(`%${search}%`);
        }

        query += ` ORDER BY s.store_name ASC LIMIT $${params.length + 1}`;
        params.push(limit);

        const result = await pool.query(query, params);
        
        return result.rows.map(row => new Store(row));
    }
}

export default StoreRepository;