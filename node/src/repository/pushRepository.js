import pool from '../config/database.js';
import PushPreference from '../model/pushPreference.js';

class PushRepository {
  async createSubscription(userId, endpoint, p256dhKey, authKey) {
    // First, check if subscription exists for this user
    const checkQuery = `
      SELECT subscription_id FROM push_subscriptions 
      WHERE user_id = $1 AND endpoint = $2
    `;
    const checkResult = await pool.query(checkQuery, [userId, endpoint]);
    
    let query;
    if (checkResult.rows.length > 0) {
      // Update existing
      query = `
        UPDATE push_subscriptions 
        SET p256dh_key = $3, auth_key = $4, created_at = NOW()
        WHERE user_id = $1 AND endpoint = $2
        RETURNING subscription_id, user_id, endpoint, p256dh_key, auth_key, created_at
      `;
    } else {
      // Insert new
      query = `
        INSERT INTO push_subscriptions (user_id, endpoint, p256dh_key, auth_key, created_at)
        VALUES ($1, $2, $3, $4, NOW())
        RETURNING subscription_id, user_id, endpoint, p256dh_key, auth_key, created_at
      `;
    }

    const result = await pool.query(query, [userId, endpoint, p256dhKey, authKey]);
    return result.rows[0];
  }

  async getSubscriptionsByUserId(userId) {
    const query = `
      SELECT subscription_id, user_id, endpoint, p256dh_key, auth_key, created_at
      FROM push_subscriptions
      WHERE user_id = $1
    `;

    const result = await pool.query(query, [userId]);
    return result.rows;
  }

  async getSubscriptionByEndpoint(endpoint) {
    const query = `
      SELECT subscription_id, user_id, endpoint, p256dh_key, auth_key, created_at
      FROM push_subscriptions
      WHERE endpoint = $1
    `;

    const result = await pool.query(query, [endpoint]);
    return result.rows[0] || null;
  }

  async deleteSubscription(subscriptionId) {
    const query = `
      DELETE FROM push_subscriptions
      WHERE subscription_id = $1
      RETURNING subscription_id
    `;

    const result = await pool.query(query, [subscriptionId]);
    return result.rowCount > 0;
  }

  async deleteSubscriptionByEndpoint(endpoint) {
    const query = `
      DELETE FROM push_subscriptions
      WHERE endpoint = $1
      RETURNING subscription_id
    `;

    const result = await pool.query(query, [endpoint]);
    return result.rowCount > 0;
  }

  async getUserPreferences(userId) {
    const query = `
      SELECT user_id, chat_enabled, auction_enabled, order_enabled, updated_at
      FROM push_preferences
      WHERE user_id = $1
    `;

    const result = await pool.query(query, [userId]);

    if (result.rows.length === 0) {
      return {
        user_id: userId,
        chat_enabled: true,
        auction_enabled: true,
        order_enabled: true,
        updated_at: null
      };
    }

    return new PushPreference(result.rows[0]);
  }

  async updateUserPreferences(userId, preferences) {
    const { chat_enabled, auction_enabled, order_enabled } = preferences;

    const query = `
      INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled, updated_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (user_id) DO UPDATE
      SET
        chat_enabled = $2,
        auction_enabled = $3,
        order_enabled = $4,
        updated_at = NOW()
      RETURNING user_id, chat_enabled, auction_enabled, order_enabled, updated_at
    `;

    const result = await pool.query(query, [
      userId,
      chat_enabled !== undefined ? chat_enabled : true,
      auction_enabled !== undefined ? auction_enabled : true,
      order_enabled !== undefined ? order_enabled : true
    ]);

    return new PushPreference(result.rows[0]);
  }

  async checkPreference(userId, notificationType) {
    const preferences = await this.getUserPreferences(userId);

    switch (notificationType) {
      case 'chat':
        return preferences.chat_enabled;
      case 'auction':
        return preferences.auction_enabled;
      case 'order':
        return preferences.order_enabled;
      default:
        return false;
    }
  }

  async getSubscriptionsByUserIds(userIds) {
    if (!userIds || userIds.length === 0) {
      return [];
    }

    const query = `
      SELECT subscription_id, user_id, endpoint, p256dh_key, auth_key, created_at
      FROM push_subscriptions
      WHERE user_id = ANY($1)
    `;

    const result = await pool.query(query, [userIds]);
    return result.rows;
  }

  async deleteAllUserSubscriptions(userId) {
    const query = `
      DELETE FROM push_subscriptions
      WHERE user_id = $1
      RETURNING subscription_id
    `;

    const result = await pool.query(query, [userId]);
    return result.rowCount;
  }
}

export default new PushRepository();
