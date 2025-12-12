import pool from '../config/database.js';
import User from '../model/user.js';

class UserRepository {
    static async findAllUsers(search = '', roleFilter = ' ', page = 1, limit = 10) {
        const offset = (page - 1) * limit;

        // Base query
        let queryBase = `FROM users WHERE role != 'ADMIN'`;
        let queryParams = [];
        let paramIndex = 1;

        // Search logic
        if (search) {
            queryBase += ` AND (name ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`;
            queryParams.push(`%${search}%`);
            paramIndex++;
        }

        // Role filter logic
        if (roleFilter && (roleFilter === 'BUYER' || roleFilter === 'SELLER')) {
            queryBase += ` AND role = $${paramIndex} `;
            queryParams.push(roleFilter);
            paramIndex++;
        }

        // Pagination logic
        const dataQuery = `
            SELECT user_id, email, name, role, address, balance, created_at 
            ${queryBase}
            ORDER BY created_at DESC
            LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
        `;
        
        // Count query
        const countQuery = `SELECT COUNT(*) as total ${queryBase}`;

        // Execute
        try {
            const dataResult = await pool.query(dataQuery, [...queryParams, limit, offset]);
            const countResult = await pool.query(countQuery, queryParams);

            return {
                users: dataResult.rows.map(row => new User(row)), 
                total: parseInt(countResult.rows[0].total)
            };
        } catch (error) {
            console.error('Error executing query', error);
            throw error;
        }
    }

    static async findUserById(client, userId) {
        const query = `
            SELECT user_id, email, name, role, address, balance, created_at
            FROM users
            WHERE user_id = $1
        `;
        const db = client || pool;
        const result = await db.query(query, [userId]);
        return result.rows[0] ? new User(result.rows[0]) : null;
    }

    static async deductBalance(client, userId, amount) {
        const query = `
            UPDATE users
            SET balance = balance - $1
            WHERE user_id = $2
            RETURNING balance
        `;
        const result = await client.query(query, [amount, userId]);
        return result.rows[0];
    }

    static async addBalance(client, userId, amount) {
        const query = `
            UPDATE users
            SET balance = balance + $1
            WHERE user_id = $2
            RETURNING balance
        `;
        const result = await client.query(query, [amount, userId]);
        return result.rows[0];
    }
}

export default UserRepository;