import pool from '../config/database.js';

class AdminRepository {
    // Mencari admin berdasarkan email
    static async findByEmail(email) {
        const query = "SELECT * FROM users WHERE email = $1 AND role = 'ADMIN'";
        const result = await pool.query(query, [email]);
        return result.rows[0]; // Return object admin atau undefined jika tidak ditemukan
    }

    // Mencari admin berdasarkan ID
    static async findById(id) {
        const query = "SELECT user_id, email, name, role FROM users WHERE user_id = $1 AND role = 'ADMIN'";
        const result = await pool.query(query, [id]);
        return result.rows[0]; // Return object admin atau undefined jika tidak ditemukan
    }
}

export default AdminRepository;