import webpush from 'web-push';
import PushRepository from '../repository/pushRepository.js';
import dotenv from 'dotenv';

dotenv.config();

// Setup VAPID
webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:admin@nimonspedia.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
);

class NotificationService {
    // Mengirim payload ke semua device user tertentu
    async sendToUser(userId, payload) {
        try {
            // Cek Preferensi
            const isEnabled = await PushRepository.checkPreference(userId, payload.data.type); // Akses payload.data.type
            
            if (!isEnabled) {
                return { success: false, reason: 'User preference disabled' };
            }

            // Ambil Subscription
            const subscriptions = await PushRepository.getSubscriptionsByUserId(userId);

            if (subscriptions.length === 0) {
                return { success: false, reason: 'No subscriptions' };
            }

            // Kirim Paralel
            const results = await Promise.allSettled(
                subscriptions.map(sub => {
                    const pushConfig = {
                        endpoint: sub.endpoint,
                        keys: { auth: sub.auth_key, p256dh: sub.p256dh_key }
                    };

                    const options = { TTL: 86400 }; 

                    return webpush.sendNotification(pushConfig, JSON.stringify(payload), options)
                        .catch(async (err) => {
                            if (err.statusCode === 410 || err.statusCode === 404) {
                                // Auto-Cleanup subscription mati
                                await PushRepository.deleteSubscription(sub.subscription_id);
                            }
                            throw err;
                        });
                })
            );
            // Statistik pengiriman
            const successful = results.filter(r => r.status === 'fulfilled').length;
            console.log(`[NOTIFICATION] Sent '${payload.data.type}' to User #${userId}. Success: ${successful}/${subscriptions.length}`);

        } catch (error) {
            console.error("NotificationService Error:", error);
        }
    }

    async notifyAuctionWin(userId, auction) {
        const payload = {
            title: 'Selamat! Anda Menang Lelang',
            body: `Anda memenangkan "${auction.product_name}" seharga Rp ${auction.current_price.toLocaleString('id-ID')}`,
            icon: '/icon-192x192.png',
            badge: '/badge-72x72.png',
            data: {
                type: 'auction',
                url: `/auction/${auction.auction_id}`
            },
            actions: [
                { action: 'open', title: 'Lihat Detail' }
            ]
        };
        await this.sendToUser(userId, payload);
    }

    async notifyOutbid(userId, auction) {
        const payload = {
            title: 'Bid Anda Terlampaui!',
            body: `Seseorang menawar lebih tinggi di "${auction.product_name}". Tawar balik sekarang!`,
            icon: '/icon-192x192.png',
            badge: '/badge-72x72.png',
            data: {
                type: 'auction',
                url: `/auction/${auction.auction_id}`
            },
            actions: [
                { action: 'open', title: 'Bid Lagi' }
            ]
        };
        await this.sendToUser(userId, payload);
    }

    async notifyOrderStatus(userId, orderId, status) {
        const statusMap = {
            'approved': 'Pesanan Dikonfirmasi',
            'on_delivery': 'Pesanan Dikirim',
            'received': 'Pesanan Tiba'
        };
        
        const payload = {
            title: `Update Pesanan #${orderId}`,
            body: `Status: ${statusMap[status] || status}`,
            icon: '/icon-192x192.png',
            badge: '/badge-72x72.png',
            data: {
                type: 'order',
                url: `/order/${orderId}`
            },
            actions: [
                { action: 'open', title: 'Cek Pesanan' }
            ]
        };
        await this.sendToUser(userId, payload);
    }

    async notifyNewChat(receiverId, senderName, messageContent) {
        const payload = {
            title: `Pesan baru dari ${senderName} 💬`,
            body: messageContent.length > 50 ? messageContent.substring(0, 50) + '...' : messageContent,
            icon: '/icon-192x192.png',
            badge: '/badge-72x72.png',
            data: {
                type: 'chat',
                url: `/chat`
            },
            actions: [
                { action: 'open', title: 'Balas' }
            ]
        };
        await this.sendToUser(receiverId, payload);
    }

    async saveSubscription(userId, subscription) {
        try {
            const { endpoint, keys } = subscription;
            if (!endpoint || !keys) throw new Error('Invalid subscription');

            await PushRepository.createSubscription(userId, endpoint, keys.p256dh, keys.auth);
            console.log(`[SUBSCRIPTION] Saved for user ${userId}`);
        } catch (error) {
            console.error('[SUBSCRIPTION] Error:', error);
            throw error;
        }
    }

    async getSubscriptionsByUserId(userId) {
        try {
            const subscriptions = await PushRepository.getSubscriptionsByUserId(userId);
            return subscriptions;
        } catch (error) {
            console.error('[SUBSCRIPTION] Get Error:', error);
            throw error;
        }
    }

    async removeSubscription(userId) {
        await PushRepository.deleteAllUserSubscriptions(userId);
    }

    async getUserPreferences(userId) {
        try {
            const preferences = await PushRepository.getUserPreferences(userId);
            return preferences;
        } catch (error) {
            console.error('[PREFERENCES] Get Error:', error);
            throw error;
        }
    }

    async updateUserPreferences(userId, preferences) {
        try {
            const dbPreferences = {
                chat_enabled: preferences.chat_enabled !== undefined ? preferences.chat_enabled : preferences.chat,
                auction_enabled: preferences.auction_enabled !== undefined ? preferences.auction_enabled : preferences.auction,
                order_enabled: preferences.order_enabled !== undefined ? preferences.order_enabled : preferences.order
            };
            
            const result = await PushRepository.updateUserPreferences(userId, dbPreferences);
            console.log(`[PREFERENCES] Updated for user ${userId}:`, dbPreferences);
            return result;
        } catch (error) {
            console.error('[PREFERENCES] Update Error:', error);
            throw error;
        }
    }
}

export default new NotificationService();