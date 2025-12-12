import NotificationService from '../service/notificationService.js';
import { sanitizeData } from '../util/sanitizer.js';

class NotificationController {
    // GET /api/notifications/public-key
    async getPublicKey(req, res) {
        try {
            const publicKey = process.env.VAPID_PUBLIC_KEY;
            
            if (!publicKey) {
                return res.status(500).json({
                    success: false,
                    message: 'VAPID Public Key belum dikonfigurasi di server.'
                });
            }

            res.status(200).json({
                success: true,
                data: {
                    publicKey: publicKey
                }
            });
        } catch (error) {
            console.error('Get VAPID Key Error:', error);
            res.status(500).json({ success: false, message: 'Server Error' });
        }
    }

    // POST /api/notifications/subscribe
    async subscribe(req, res) {
        try {
            const userId = req.user.id; 
             
            const subscription = sanitizeData(req.body);

            if (!subscription || !subscription.endpoint || !subscription.keys) {
                return res.status(400).json({
                    success: false,
                    message: 'Data subscription tidak valid.'
                });
            }

            await NotificationService.saveSubscription(userId, subscription);

            res.status(201).json({
                success: true,
                message: 'Device berhasil didaftarkan untuk notifikasi.'
            });

        } catch (error) {
            console.error('Subscribe Error:', error);
            res.status(500).json({
                success: false,
                message: error.message || 'Gagal menyimpan subscription.'
            });
        }
    }

    // DELETE /api/notifications/unsubscribe
    async unsubscribe(req, res) {
        try {
            const userId = req.user.id;

            await NotificationService.removeSubscription(userId);

            res.status(200).json({
                success: true,
                message: 'Notifikasi dimatikan.'
            });

        } catch (error) {
            console.error('Unsubscribe Error:', error);
            res.status(500).json({ success: false, message: 'Server Error' });
        }
    }

    // GET /api/notifications/preferences
    async getPreferences(req, res) {
        try {
            const userId = req.user.id;
            const preferences = await NotificationService.getUserPreferences(userId);
            res.status(200).json({ success: true, data: preferences });
        } catch (error) {
            console.error('Get Preferences Error:', error);
            res.status(500).json({ success: false, message: 'Failed to get preferences.' });
        }
    }

    // PUT /api/notifications/preferences
    async updatePreferences(req, res) {
        try {
            const userId = req.user.id;
            const cleanBody = sanitizeData(req.body);
            
            const result = await NotificationService.updateUserPreferences(userId, cleanBody);
            res.status(200).json({ success: true, data: result, message: 'Preferences updated.' });
        } catch (error) {
            console.error('Update Preferences Error:', error);
            res.status(500).json({ success: false, message: 'Failed to update preferences.' });
        }
    }

    // GET /api/notifications/subscriptions
    async getSubscriptions(req, res) {
        try {
            const userId = req.user.id;
            const subscriptions = await NotificationService.getSubscriptionsByUserId(userId);
            res.status(200).json({ success: true, data: subscriptions });
        } catch (error) {
            console.error('Get Subscriptions Error:', error);
            res.status(500).json({ success: false, message: 'Failed to get subscriptions.' });
        }
    }

    // POST /api/notifications/test
    async sendTestNotification(req, res) {
        try {
            const userId = req.user.id;
            const cleanBody = sanitizeData(req.body);

            const payload = {
                title: cleanBody.title || 'Tes Notifikasi',
                body: cleanBody.body || 'Ini adalah notifikasi tes dari sistem.',
                data: { type: 'test' }
            };

            await NotificationService.sendToUser(userId, payload);

            res.status(200).json({ success: true, message: 'Notifikasi tes dikirim!' });

        } catch (error) {
            res.status(500).json({ success: false, message: 'Gagal kirim tes.' });
        }
    }

    // POST /api/notifications/send
    async sendNotification(req, res) {
        try {
            // Validate internal request
            const internalHeader = req.headers['x-internal-request'];
            if (!internalHeader || internalHeader !== 'true') {
                return res.status(403).json({ 
                    success: false, 
                    message: 'Forbidden: Internal API only' 
                });
            }

            const { userId, notification } = req.body;

            if (!userId || !notification) {
                return res.status(400).json({
                    success: false,
                    message: 'userId dan notification wajib diisi.'
                });
            }

            await NotificationService.sendToUser(userId, notification);

            res.status(200).json({ 
                success: true, 
                message: 'Notification sent successfully' 
            });

        } catch (error) {
            console.error('Send Notification Error:', error);
            res.status(500).json({ 
                success: false, 
                message: 'Failed to send notification' 
            });
        }
    }
}

export default new NotificationController();