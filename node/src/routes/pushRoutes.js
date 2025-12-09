import express from 'express';
import pushRepository from '../repository/pushRepository.js';
import pushNotificationService from '../service/pushNotificationService.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * GET /api/node/push/vapid-public-key
 * Get VAPID public key for client subscription
 */
router.get('/vapid-public-key', (req, res) => {
  try {
    const publicKey = pushNotificationService.getPublicKey();

    if (!publicKey) {
      return res.status(500).json({
        success: false,
        message: 'VAPID public key not configured'
      });
    }

    res.json({
      success: true,
      data: {
        publicKey
      }
    });
  } catch (error) {
    console.error('Error getting VAPID public key:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get VAPID public key'
    });
  }
});

/**
 * POST /api/node/push/subscribe
 * Subscribe to push notifications
 */
router.post('/subscribe', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.user;
    const { endpoint, keys } = req.body;

    if (!endpoint || !keys || !keys.p256dh || !keys.auth) {
      return res.status(400).json({
        success: false,
        message: 'Invalid subscription data'
      });
    }

    // Create or update subscription
    const subscription = await pushRepository.createSubscription(
      user_id,
      endpoint,
      keys.p256dh,
      keys.auth
    );

    res.status(201).json({
      success: true,
      data: subscription,
      message: 'Successfully subscribed to push notifications'
    });
  } catch (error) {
    console.error('Error subscribing to push notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to subscribe to push notifications'
    });
  }
});

/**
 * DELETE /api/node/push/unsubscribe
 * Unsubscribe from push notifications
 */
router.delete('/unsubscribe', authMiddleware, async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        success: false,
        message: 'Endpoint is required'
      });
    }

    const success = await pushRepository.deleteSubscriptionByEndpoint(endpoint);

    if (!success) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    res.json({
      success: true,
      message: 'Successfully unsubscribed from push notifications'
    });
  } catch (error) {
    console.error('Error unsubscribing from push notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to unsubscribe from push notifications'
    });
  }
});

/**
 * GET /api/node/push/preferences
 * Get user's push notification preferences
 */
router.get('/preferences', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.user;

    const preferences = await pushRepository.getUserPreferences(user_id);

    res.json({
      success: true,
      data: preferences
    });
  } catch (error) {
    console.error('Error getting push preferences:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get push preferences'
    });
  }
});

/**
 * PUT /api/node/push/preferences
 * Update user's push notification preferences
 */
router.put('/preferences', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.user;
    const { chat_enabled, auction_enabled, order_enabled } = req.body;

    const preferences = await pushRepository.updateUserPreferences(user_id, {
      chat_enabled,
      auction_enabled,
      order_enabled
    });

    res.json({
      success: true,
      data: preferences,
      message: 'Preferences updated successfully'
    });
  } catch (error) {
    console.error('Error updating push preferences:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update push preferences'
    });
  }
});

/**
 * GET /api/node/push/subscriptions
 * Get user's active subscriptions
 */
router.get('/subscriptions', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.user;

    const subscriptions = await pushRepository.getSubscriptionsByUserId(user_id);

    res.json({
      success: true,
      data: subscriptions
    });
  } catch (error) {
    console.error('Error getting subscriptions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get subscriptions'
    });
  }
});

/**
 * POST /api/node/push/test
 * Send a test notification (for development/testing)
 */
router.post('/test', authMiddleware, async (req, res) => {
  try {
    const { user_id } = req.user;
    const { type = 'chat', title, body } = req.body;

    const payload = {
      title: title || 'Test Notification',
      body: body || 'This is a test notification from Nimonspedia',
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      data: {
        type: 'test',
        url: '/'
      }
    };

    const result = await pushNotificationService.sendNotification(user_id, payload, type);

    res.json({
      success: true,
      data: result,
      message: 'Test notification sent'
    });
  } catch (error) {
    console.error('Error sending test notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send test notification'
    });
  }
});

export default router;
