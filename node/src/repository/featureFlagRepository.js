import pool from '../config/database.js';
import FeatureAccess from '../model/featureAccess.js';

class FeatureFlagRepository {
    // Mendapatkan semua feature flag global
    static async getGlobalFlags() {
        const query = `
            SELECT * FROM user_feature_access
            WHERE user_id IS NULL
            ORDER BY feature_name ASC
        `;
        const result = await pool.query(query);
        return result.rows.map(row => new FeatureAccess(row));
    }

    // Ambil flag spesifik user
    static async getUserFlags(userId) {
        const query = `
            SELECT * FROM user_feature_access
            WHERE user_id = $1
        `;
        const result = await pool.query(query, [userId]);
        return result.rows.map(row => new FeatureAccess(row));
    }

    // Update atau insert flag
    static async upsertFlag({ userId, featureName, isEnabled, reason }) {
        const client = await pool.connect();
        
        try {
            await client.query('BEGIN');

            const deleteQuery = `
                DELETE FROM user_feature_access 
                WHERE feature_name = $1 
                  AND (user_id = $2 OR ($2 IS NULL AND user_id IS NULL))
            `;
            await client.query(deleteQuery, [featureName, userId || null]);

            const insertQuery = `
                INSERT INTO user_feature_access (user_id, feature_name, is_enabled, reason, updated_at)
                VALUES ($1, $2, $3, $4, NOW())
                RETURNING *; 
            `;
            const result = await client.query(insertQuery, [userId || null, featureName, isEnabled, reason]);

            await client.query('COMMIT');
            return new FeatureAccess(result.rows[0]);

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }

    // Cek akses fitur untuk user tertentu
    static async checkAccess(userId, featureName) {
        const query = `
            SELECT 
                is_enabled, 
                reason,
                CASE WHEN user_id IS NOT NULL THEN 'USER_SPECIFIC' ELSE 'GLOBAL' END as type
            FROM user_feature_access
            WHERE feature_name = $1 
              AND (user_id = $2 OR user_id IS NULL)
            ORDER BY user_id NULLS LAST
            LIMIT 1;
        `;

        const params = [featureName, userId || null];
        
        const result = await pool.query(query, params);
        
        return result.rows[0] || null;
    }
}

export default FeatureFlagRepository;