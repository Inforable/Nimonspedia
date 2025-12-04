import pool from '../config/database.js';

class FeatureFlagRepository {
    // Mendapatkan semua feature flag global
    static async getGlobalFlags() {
        const query = `
            SELECT * FROM user_feature_access
            WHERE user_id IS NULL
            ORDER BY feature_name ASC
        `;
        const result = await pool.query(query);
        return result.rows;
    }

    // Ambil flag spesifik user
    static async getUserFlags(userId) {
        const query = `
            SELECT * FROM user_feature_access
            WHERE user_id = $1
        `;
        const result = await pool.query(query, [userId]);
        return result.rows;
    }

    // Update atau insert flag
    static async upsertFlag({ userId, featureName, isEnabled, reason }) {
        // Cek apakah flag sudah ada
        let checkQuery = `
            SELECT access_id FROM user_feature_access
            WHERE feature_name = $1 AND
        `;
        let checkParams = [featureName];

        if (userId) {
            checkQuery += ` user_id = $2 `;
            checkParams.push(userId);
        } else {
            checkQuery += ` user_id IS NULL `;
        }

        const checkResult = await pool.query(checkQuery, checkParams);

        if (checkResult.rows.length > 0) {
            // Update existing flag
            let updateQuery = `
                UPDATE user_feature_access
                SET is_enabled = $1, reason = $2, updated_at = NOW()
                WHERE feature_name = $3 AND
            `;
            let updateParams = [isEnabled, reason, featureName];

            if (userId) {
                updateQuery += ` user_id = $4 `;
                updateParams.push(userId);
            } else {
                updateQuery += ` user_id IS NULL `;
            }

            updateQuery += ` RETURNING *`;
            
            const result = await pool.query(updateQuery, updateParams);
            return result.rows[0];
        } else {
            // Insert new flag
            const insertQuery = `
                INSERT INTO user_feature_access (user_id, feature_name, is_enabled, reason, created_at, updated_at)
                VALUES ($1, $2, $3, $4, NOW(), NOW())
            `;
            const result = await pool.query(insertQuery, [userId || null, featureName, isEnabled, reason]);
            return result.rows[0];
        }
    }
}

export default FeatureFlagRepository;