import express from 'express';
import NotificationService from '../service/notificationService.js';

const router = express.Router();

// POST /api/notifications/subscribe
router.post('/subscribe', async (req, res) => {
    try {
        const { subscription, userId } = req.body;

        if (!subscription || !userId) {
            return res.status(400).json({
                success: false,
                message: 'Subscription and userId are required'
            });
        }

        await NotificationService.saveSubscription(userId, subscription);

        res.status(200).json({
            success: true,
            message: 'Subscription saved successfully'
        });

    } catch (error) {
        console.error('Error saving subscription:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to save subscription'
        });
    }
});

// POST /api/notifications/unsubscribe
router.post('/unsubscribe', async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'userId is required'
            });
        }

        await NotificationService.removeSubscription(userId);

        res.status(200).json({
            success: true,
            message: 'Subscription removed successfully'
        });

    } catch (error) {
        console.error('Error removing subscription:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to remove subscription'
        });
    }
});

// GET /api/notifications/vapid-public-key
router.get('/vapid-public-key', (req, res) => {
    const publicKey = process.env.VAPID_PUBLIC_KEY;

    if (!publicKey) {
        return res.status(500).json({
            success: false,
            message: 'VAPID public key not configured'
        });
    }

    res.status(200).json({
        success: true,
        data: {
            publicKey
        }
    });
});

export default router;
