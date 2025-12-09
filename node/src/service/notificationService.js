import webpush from 'web-push';
import pool from '../config/database.js'; 
import dotenv from 'dotenv';

dotenv.config();

webpush.setVapidDetails(
    `mailto:${process.env.VAPID_EMAIL}`,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
);

class NotificationService {

    /**
     * CORE FUNCTION: Mengirim payload ke semua device user tertentu
     * @param {number} userId - Target User ID
     * @param {object} payload - { title, body, url, type }
     */
    async sendToUser(userId, payload) {
        try {
            // A. Cek Preferensi User
            // Default true jika belum di-set
            const prefQuery = `SELECT * FROM push_preferences WHERE user_id = $1`;
            const prefRes = await pool.query(prefQuery, [userId]);
            const pref = prefRes.rows[0];

            // Filter berdasarkan tipe notifikasi
            if (pref) {
                if (payload.type === 'chat' && !pref.chat_enabled) return;
                if (payload.type === 'auction' && !pref.auction_enabled) return;
                if (payload.type === 'order' && !pref.order_enabled) return;
            }

            // Ambil Semua Subscription Aktif User
            const subQuery = `SELECT * FROM push_subscriptions WHERE user_id = $1`;
            const subRes = await pool.query(subQuery, [userId]);
            const subscriptions = subRes.rows;

            if (subscriptions.length === 0) {
                console.log(`[NOTIFICATION] ❌ User #${userId} has NO push subscriptions registered. Cannot send '${payload.type}' notification.`);
                return; // Tidak ada device terdaftar
            }

            console.log(`[NOTIFICATION] ✓ Sending '${payload.type}' notification to User #${userId} (${subscriptions.length} devices)`);

            // Kirim Paralel ke Semua Device
            const notifications = subscriptions.map(sub => {
                const pushConfig = {
                    endpoint: sub.endpoint,
                    keys: {
                        auth: sub.auth_key,
                        p256dh: sub.p256dh_key
                    }
                };

                return webpush.sendNotification(pushConfig, JSON.stringify(payload))
                    .catch(async (err) => {
                        // Auto-Cleanup: Hapus subscription jika endpoint sudah tidak valid (Expired/Unsubscribed)
                        if (err.statusCode === 410 || err.statusCode === 404) {
                            console.log(`Removing dead subscription #${sub.subscription_id}`);
                            await pool.query(`DELETE FROM push_subscriptions WHERE subscription_id = $1`, [sub.subscription_id]);
                        } else {
                            console.error("Push Error:", err.body || err);
                        }
                    });
            });

            await Promise.all(notifications);

        } catch (error) {
            console.error("NotificationService Error:", error);
        }
    }

    // --- PUBLIC METHODS (Business Logic) ---

    /**
     * Trigger: Saat AuctionWorkerService menutup lelang
     * Use Case: Auction Win Notification
     */
    async notifyAuctionWin(userId, auction) {
        const payload = {
            title: 'Selamat! Anda Menang Lelang',
            body: `Anda memenangkan "${auction.product_name}" seharga Rp ${auction.current_price.toLocaleString()}`,
            url: `/auction/${auction.auction_id}`,
            type: 'auction'
        };
        await this.sendToUser(userId, payload);
    }

    /**
     * Trigger: Saat ada bid baru yang lebih tinggi (Socket Handler)
     * Use Case: Outbid Notification
     */
    async notifyOutbid(userId, auction) {
        const payload = {
            title: 'Bid Anda Terlampaui!',
            body: `Seseorang menawar lebih tinggi di "${auction.product_name}". Tawar balik sekarang sebelum waktu habis!`,
            url: `/auction/${auction.auction_id}`,
            type: 'auction'
        };
        await this.sendToUser(userId, payload);
    }

    /**
     * Trigger: Saat Order status berubah (via Webhook/PHP Bridge)
     * Use Case: Order Notification
     */
    async notifyOrderStatus(userId, orderId, status) {
        const statusMap = {
            'approved': 'Pesanan Dikonfirmasi',
            'on_delivery': 'Pesanan Dikirim',
            'received': 'Pesanan Tiba'
        };
        
        const payload = {
            title: `Update Pesanan #${orderId}`,
            body: `Status pesanan Anda sekarang: ${statusMap[status] || status}`,
            url: `/order/${orderId}`,
            type: 'order'
        };
        await this.sendToUser(userId, payload);
    }

    /**
     * Trigger: Saat ada chat masuk (Socket Handler)
     * Use Case: Chat Notification
     */
    async notifyNewChat(receiverId, senderName, messageContent) {
        const payload = {
            title: `Pesan baru dari ${senderName}`,
            body: messageContent.length > 50 ? messageContent.substring(0, 50) + '...' : messageContent,
            url: `/chat`, // Atau URL spesifik room
            type: 'chat'
        };
        await this.sendToUser(receiverId, payload);
    }

    /**
     * Save push subscription for a user
     * @param {number} userId - User ID
     * @param {object} subscription - Push subscription object from browser
     */
    async saveSubscription(userId, subscription) {
        try {
            const { endpoint, keys } = subscription;
            
            if (!endpoint || !keys || !keys.auth || !keys.p256dh) {
                throw new Error('Invalid subscription object');
            }

            // Check if subscription already exists
            const checkQuery = `SELECT subscription_id FROM push_subscriptions WHERE endpoint = $1`;
            const checkRes = await pool.query(checkQuery, [endpoint]);

            if (checkRes.rows.length > 0) {
                // Update existing subscription
                const updateQuery = `
                    UPDATE push_subscriptions 
                    SET user_id = $1, auth_key = $2, p256dh_key = $3, updated_at = NOW()
                    WHERE endpoint = $4
                `;
                await pool.query(updateQuery, [userId, keys.auth, keys.p256dh, endpoint]);
                console.log(`[SUBSCRIPTION] Updated existing subscription for user ${userId}`);
            } else {
                // Insert new subscription
                const insertQuery = `
                    INSERT INTO push_subscriptions (user_id, endpoint, auth_key, p256dh_key)
                    VALUES ($1, $2, $3, $4)
                `;
                await pool.query(insertQuery, [userId, endpoint, keys.auth, keys.p256dh]);
                console.log(`[SUBSCRIPTION] Saved new subscription for user ${userId}`);
            }

            // Initialize preferences if not exists
            const prefCheckQuery = `SELECT user_id FROM push_preferences WHERE user_id = $1`;
            const prefCheckRes = await pool.query(prefCheckQuery, [userId]);
            
            if (prefCheckRes.rows.length === 0) {
                const prefInsertQuery = `
                    INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled)
                    VALUES ($1, TRUE, TRUE, TRUE)
                `;
                await pool.query(prefInsertQuery, [userId]);
                console.log(`[SUBSCRIPTION] Initialized preferences for user ${userId}`);
            }

        } catch (error) {
            console.error('[SUBSCRIPTION] Error saving subscription:', error);
            throw error;
        }
    }

    /**
     * Remove all push subscriptions for a user
     * @param {number} userId - User ID
     */
    async removeSubscription(userId) {
        try {
            const query = `DELETE FROM push_subscriptions WHERE user_id = $1`;
            const result = await pool.query(query, [userId]);
            console.log(`[SUBSCRIPTION] Removed ${result.rowCount} subscription(s) for user ${userId}`);
        } catch (error) {
            console.error('[SUBSCRIPTION] Error removing subscription:', error);
            throw error;
        }
    }
}

export default new NotificationService();