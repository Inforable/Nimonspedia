import pool from '../config/database.js';

class UserRepository {
    static async findAllUsers() {
        const query = `
            SELECT user_id, email, name, role, address, balance, created_at
            FROM users
            WHERE role != 'ADMIN'
            ORDER BY created_at DESC
        `;
        const result = await pool.query(query);
        return result.rows; 
    }

    static async findUserById(client, userId) {
        const query = `
            SELECT user_id, email, name, role, address, balance, created_at
            FROM users
            WHERE user_id = $1
        `;
        const result = await client.query(query, [userId]);
        return result.rows[0] || null; 
    }

    static async deductBalance(client, userId, amount) {
        const query = `
            UPDATE users
            SET balance = balance - $1
            WHERE user_id = $2
        `;
        await client.query(query, [amount, userId]);
    }

    static async addBalance(client, userId, amount) {
        const query = `
            UPDATE users
            SET balance = balance + $1
            WHERE user_id = $2
        `;
        await client.query(query, [amount, userId]);
    }
}

export default UserRepository;