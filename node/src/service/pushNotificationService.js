import { createRequire } from 'module';
import pushRepository from '../repository/pushRepository.js';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

class PushNotificationService {
  constructor() {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:admin@nimonspedia.com';

    if (publicKey && privateKey) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
    }
  }

  async sendNotification(userId, payload, notificationType = 'chat') {
    try {
      const preferenceEnabled = await pushRepository.checkPreference(userId, notificationType);

      if (!preferenceEnabled) {
        return { success: false, reason: 'User preference disabled' };
      }

      const subscriptions = await pushRepository.getSubscriptionsByUserId(userId);

      if (subscriptions.length === 0) {
        return { success: false, reason: 'No subscriptions' };
      }

      const results = await Promise.allSettled(
        subscriptions.map(subscription =>
          this.sendToSubscription(subscription, payload)
        )
      );

      const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
      const failed = results.filter(r => r.status === 'rejected' || !r.value.success).length;

      return {
        success: successful > 0,
        total: subscriptions.length,
        successful,
        failed
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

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
        TTL: 86400,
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
      if (error.statusCode === 410 || error.statusCode === 404) {
        await this.handleFailedSubscription(subscription.subscription_id);
      }

      return { success: false, error: error.message };
    }
  }

  async sendChatNotification(recipientId, senderName, messageText, roomId) {
    const payload = {
      title: `Pesan baru dari ${senderName}`,
      body: messageText.substring(0, 100),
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

  async sendAuctionWinNotification(userId, auctionId, finalBid, productName) {
    const payload = {
      title: 'Selamat! Anda memenangkan lelang!',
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

  async sendAuctionEndingSoonNotification(userId, auctionId, productName, minutesLeft) {
    const payload = {
      title: 'Lelang akan segera berakhir!',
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

  async sendOrderNotification(userId, orderId, status, productName) {
    const statusMessages = {
      approved: 'Pesanan Anda telah disetujui',
      rejected: 'Pesanan Anda ditolak',
      on_delivery: 'Pesanan Anda sedang dikirim',
      received: 'Pesanan Anda telah diterima'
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

  async handleFailedSubscription(subscriptionId) {
    try {
      await pushRepository.deleteSubscription(subscriptionId);
    } catch (error) {
    }
  }

  getPublicKey() {
    return process.env.VAPID_PUBLIC_KEY || '';
  }
}

export default new PushNotificationService();
