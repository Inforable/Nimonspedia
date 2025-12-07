import pool from '../config/database.js';

/**
 * Push Notification Repository
 * Handles all database operations for push subscriptions and preferences
 */
class PushRepository {
  /**
   * Create a new push subscription
   * @param {number} userId - User ID
   * @param {string} endpoint - Push service endpoint
   * @param {string} p256dhKey - Public key for encryption
   * @param {string} authKey - Auth secret for encryption
   * @returns {Promise<Object>} Created subscription
   */
  async createSubscription(userId, endpoint, p256dhKey, authKey) {
    const query = `
      INSERT INTO push_subscriptions (user_id, endpoint, p256dh_key, auth_key, created_at)
      VALUES ($1, $2, $3, $4, NOW())
      ON CONFLICT (endpoint) DO UPDATE
      SET user_id = $1, p256dh_key = $3, auth_key = $4, created_at = NOW()
      RETURNING subscription_id, user_id, endpoint, p256dh_key, auth_key, created_at
    `;

    const result = await pool.query(query, [userId, endpoint, p256dhKey, authKey]);
    return result.rows[0];
  }

  /**
   * Get all subscriptions for a user
   * @param {number} userId - User ID
   * @returns {Promise<Array>} List of subscriptions
   */
  async getSubscriptionsByUserId(userId) {
    const query = `
      SELECT subscription_id, user_id, endpoint, p256dh_key, auth_key, created_at
      FROM push_subscriptions
      WHERE user_id = $1
    `;

    const result = await pool.query(query, [userId]);
    return result.rows;
  }

  /**
   * Get a subscription by endpoint
   * @param {string} endpoint - Endpoint URL
   * @returns {Promise<Object|null>} Subscription or null
   */
  async getSubscriptionByEndpoint(endpoint) {
    const query = `
      SELECT subscription_id, user_id, endpoint, p256dh_key, auth_key, created_at
      FROM push_subscriptions
      WHERE endpoint = $1
    `;

    const result = await pool.query(query, [endpoint]);
    return result.rows[0] || null;
  }

  /**
   * Delete a subscription
   * @param {number} subscriptionId - Subscription ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteSubscription(subscriptionId) {
    const query = `
      DELETE FROM push_subscriptions
      WHERE subscription_id = $1
      RETURNING subscription_id
    `;

    const result = await pool.query(query, [subscriptionId]);
    return result.rowCount > 0;
  }

  /**
   * Delete subscription by endpoint
   * @param {string} endpoint - Endpoint URL
   * @returns {Promise<boolean>} Success status
   */
  async deleteSubscriptionByEndpoint(endpoint) {
    const query = `
      DELETE FROM push_subscriptions
      WHERE endpoint = $1
      RETURNING subscription_id
    `;

    const result = await pool.query(query, [endpoint]);
    return result.rowCount > 0;
  }

  /**
   * Get user preferences for push notifications
   * @param {number} userId - User ID
   * @returns {Promise<Object>} User preferences
   */
  async getUserPreferences(userId) {
    const query = `
      SELECT user_id, chat_enabled, auction_enabled, order_enabled, updated_at
      FROM push_preferences
      WHERE user_id = $1
    `;

    const result = await pool.query(query, [userId]);

    // If no preferences exist, return defaults
    if (result.rows.length === 0) {
      return {
        user_id: userId,
        chat_enabled: true,
        auction_enabled: true,
        order_enabled: true,
        updated_at: null
      };
    }

    return result.rows[0];
  }

  /**
   * Update user preferences for push notifications
   * @param {number} userId - User ID
   * @param {Object} preferences - Preferences object
   * @returns {Promise<Object>} Updated preferences
   */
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

    return result.rows[0];
  }

  /**
   * Check if user has preference enabled for a notification type
   * @param {number} userId - User ID
   * @param {string} notificationType - Type: 'chat', 'auction', 'order'
   * @returns {Promise<boolean>} Enabled status
   */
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

  /**
   * Get all active subscriptions for multiple users
   * @param {Array<number>} userIds - Array of user IDs
   * @returns {Promise<Array>} List of subscriptions
   */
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

  /**
   * Delete all subscriptions for a user
   * @param {number} userId - User ID
   * @returns {Promise<number>} Number of deleted subscriptions
   */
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
