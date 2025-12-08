import pool from '../config/database.js';

class FeatureRepository {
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
        
        return result.rows[0];
    }
}

export default FeatureRepository;