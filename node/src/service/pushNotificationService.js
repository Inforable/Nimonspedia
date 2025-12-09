import { createRequire } from 'module';
import pushRepository from '../repository/pushRepository.js';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

/**
 * Push Notification Service
 * Handles sending push notifications to users
 */
class PushNotificationService {
  constructor() {
    // Configure web-push with VAPID keys
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:admin@nimonspedia.com';

    if (publicKey && privateKey) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      console.log('✓ Web Push configured with VAPID keys');
    } else {
      console.warn('⚠️  VAPID keys not configured. Push notifications will not work.');
    }
  }

  /**
   * Send a push notification to a user
   * @param {number} userId - User ID
   * @param {Object} payload - Notification payload
   * @param {string} notificationType - Type: 'chat', 'auction', 'order'
   * @returns {Promise<Object>} Send results
   */
  async sendNotification(userId, payload, notificationType = 'chat') {
    try {
      // Check if user has this notification type enabled
      const preferenceEnabled = await pushRepository.checkPreference(userId, notificationType);

      if (!preferenceEnabled) {
        console.log(`Notification not sent: User ${userId} has ${notificationType} notifications disabled`);
        return { success: false, reason: 'User preference disabled' };
      }

      // Get user's subscriptions
      const subscriptions = await pushRepository.getSubscriptionsByUserId(userId);

      if (subscriptions.length === 0) {
        console.log(`No subscriptions found for user ${userId}`);
        return { success: false, reason: 'No subscriptions' };
      }

      // Send to all user's subscriptions
      const results = await Promise.allSettled(
        subscriptions.map(subscription =>
          this.sendToSubscription(subscription, payload)
        )
      );

      // Count successes and failures
      const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
      const failed = results.filter(r => r.status === 'rejected' || !r.value.success).length;

      return {
        success: successful > 0,
        total: subscriptions.length,
        successful,
        failed
      };
    } catch (error) {
      console.error('Error sending notification:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send notification to a specific subscription
   * @param {Object} subscription - Subscription object
   * @param {Object} payload - Notification payload
   * @returns {Promise<Object>} Send result
   */
  async sendToSubscription(subscription, payload) {
    try {
      const pushSubscription = {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.p256dh_key,
          auth: subscription.auth_key
        }
      };

      const options = {
        TTL: 86400, // 24 hours
        vapidDetails: {
          subject: process.env.VAPID_SUBJECT || 'mailto:admin@nimonspedia.com',
          publicKey: process.env.VAPID_PUBLIC_KEY,
          privateKey: process.env.VAPID_PRIVATE_KEY
        }
      };

      await webpush.sendNotification(
        pushSubscription,
        JSON.stringify(payload),
        options
      );

      return { success: true };
    } catch (error) {
      console.error('Error sending to subscription:', error);

      // Handle expired/invalid subscriptions
      if (error.statusCode === 410 || error.statusCode === 404) {
        console.log(`Removing invalid subscription: ${subscription.endpoint}`);
        await this.handleFailedSubscription(subscription.subscription_id);
      }

      return { success: false, error: error.message };
    }
  }

  /**
   * Send chat notification
   * @param {number} recipientId - Recipient user ID
   * @param {string} senderName - Sender's name
   * @param {string} messageText - Message content
   * @param {number} roomId - Chat room ID
   * @returns {Promise<Object>} Send result
   */
  async sendChatNotification(recipientId, senderName, messageText, roomId) {
    const payload = {
      title: `Pesan baru dari ${senderName}`,
      body: messageText.substring(0, 100), // Truncate long messages
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      data: {
        type: 'chat',
        room_id: roomId,
        sender_name: senderName,
        url: `/chat/${roomId}`
      },
      actions: [
        {
          action: 'open',
          title: 'Buka Chat'
        },
        {
          action: 'close',
          title: 'Tutup'
        }
      ]
    };

    return await this.sendNotification(recipientId, payload, 'chat');
  }

  /**
   * Send auction outbid notification
   * @param {number} userId - User ID who was outbid
   * @param {number} auctionId - Auction ID
   * @param {number} currentBid - New highest bid amount
   * @returns {Promise<Object>} Send result
   */
  async sendAuctionOutbidNotification(userId, auctionId, currentBid) {
    const payload = {
      title: 'Anda telah kalah bid!',
      body: `Bid Anda telah terlampaui. Bid tertinggi sekarang: Rp ${currentBid.toLocaleString('id-ID')}`,
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      data: {
        type: 'auction_outbid',
        auction_id: auctionId,
        current_bid: currentBid,
        url: `/auction/${auctionId}`
      },
      actions: [
        {
          action: 'open',
          title: 'Lihat Lelang'
        }
      ]
    };

    return await this.sendNotification(userId, payload, 'auction');
  }

  /**
   * Send auction win notification
   * @param {number} userId - Winner user ID
   * @param {number} auctionId - Auction ID
   * @param {number} finalBid - Final bid amount
   * @param {string} productName - Product name
   * @returns {Promise<Object>} Send result
   */
  async sendAuctionWinNotification(userId, auctionId, finalBid, productName) {
    const payload = {
      title: '🎉 Selamat! Anda memenangkan lelang!',
      body: `Anda memenangkan "${productName}" dengan bid Rp ${finalBid.toLocaleString('id-ID')}`,
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      data: {
        type: 'auction_win',
        auction_id: auctionId,
        final_bid: finalBid,
        product_name: productName,
        url: `/auction/${auctionId}`
      },
      actions: [
        {
          action: 'open',
          title: 'Lihat Detail'
        }
      ]
    };

    return await this.sendNotification(userId, payload, 'auction');
  }

  /**
   * Send auction ending soon notification
   * @param {number} userId - User ID
   * @param {number} auctionId - Auction ID
   * @param {string} productName - Product name
   * @param {number} minutesLeft - Minutes until auction ends
   * @returns {Promise<Object>} Send result
   */
  async sendAuctionEndingSoonNotification(userId, auctionId, productName, minutesLeft) {
    const payload = {
      title: '⏰ Lelang akan segera berakhir!',
      body: `"${productName}" akan berakhir dalam ${minutesLeft} menit`,
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      data: {
        type: 'auction_ending',
        auction_id: auctionId,
        product_name: productName,
        minutes_left: minutesLeft,
        url: `/auction/${auctionId}`
      },
      actions: [
        {
          action: 'open',
          title: 'Bid Sekarang'
        }
      ]
    };

    return await this.sendNotification(userId, payload, 'auction');
  }

  /**
   * Send order status notification
   * @param {number} userId - User ID
   * @param {number} orderId - Order ID
   * @param {string} status - New order status
   * @param {string} productName - Product name
   * @returns {Promise<Object>} Send result
   */
  async sendOrderNotification(userId, orderId, status, productName) {
    const statusMessages = {
      approved: '✅ Pesanan Anda telah disetujui',
      rejected: '❌ Pesanan Anda ditolak',
      on_delivery: '🚚 Pesanan Anda sedang dikirim',
      received: '📦 Pesanan Anda telah diterima'
    };

    const payload = {
      title: statusMessages[status] || 'Status pesanan berubah',
      body: `Status "${productName}" telah diperbarui`,
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      data: {
        type: 'order',
        order_id: orderId,
        status: status,
        product_name: productName,
        url: `/orders/${orderId}`
      },
      actions: [
        {
          action: 'open',
          title: 'Lihat Pesanan'
        }
      ]
    };

    return await this.sendNotification(userId, payload, 'order');
  }

  /**
   * Handle failed subscription (remove from database)
   * @param {number} subscriptionId - Subscription ID
   * @returns {Promise<void>}
   */
  async handleFailedSubscription(subscriptionId) {
    try {
      await pushRepository.deleteSubscription(subscriptionId);
      console.log(`Deleted failed subscription: ${subscriptionId}`);
    } catch (error) {
      console.error('Error deleting failed subscription:', error);
    }
  }

  /**
   * Get VAPID public key (for client subscription)
   * @returns {string} Public key
   */
  getPublicKey() {
    return process.env.VAPID_PUBLIC_KEY || '';
  }
}

export default new PushNotificationService();
