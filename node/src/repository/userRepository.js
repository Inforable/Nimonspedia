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
}

export default UserRepository;