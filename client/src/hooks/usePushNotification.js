import { useState, useEffect, useCallback } from 'react';
import { nodeApi } from '../api/axios';
import {
  setupPushNotifications,
  getNotificationPermission,
  requestNotificationPermission,
  getPushSubscription,
  unsubscribeFromPush,
  isNotificationSupported,
  isPushSupported
} from '../utils/registerServiceWorker';

/**
 * Custom hook for managing push notifications
 */
export const usePushNotification = () => {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState('default');
  const [subscription, setSubscription] = useState(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Check if push notifications are supported
   */
  useEffect(() => {
    const supported = isNotificationSupported() && isPushSupported();
    setIsSupported(supported);

    if (supported) {
      const currentPermission = getNotificationPermission();
      setPermission(currentPermission);
    }
  }, []);

  /**
   * Get VAPID public key from server
   */
  const getVapidPublicKey = useCallback(async () => {
    try {
      const response = await nodeApi.get('/push/vapid-public-key');
      return response.data.data.publicKey;
    } catch (err) {
      console.error('Error getting VAPID public key:', err);
      throw new Error('Failed to get VAPID public key');
    }
  }, []);

  /**
   * Send subscription to server
   */
  const sendSubscriptionToServer = useCallback(async (pushSubscription) => {
    try {
      const subscriptionData = {
        endpoint: pushSubscription.endpoint,
        keys: {
          p256dh: btoa(
            String.fromCharCode.apply(
              null,
              new Uint8Array(pushSubscription.getKey('p256dh'))
            )
          ),
          auth: btoa(
            String.fromCharCode.apply(
              null,
              new Uint8Array(pushSubscription.getKey('auth'))
            )
          )
        }
      };

      await nodeApi.post('/push/subscribe', subscriptionData);
      console.log('Subscription sent to server successfully');
    } catch (err) {
      console.error('Error sending subscription to server:', err);
      throw err;
    }
  }, []);

  /**
   * Subscribe to push notifications
   */
  const subscribe = useCallback(async () => {
    if (!isSupported) {
      setError('Push notifications are not supported in this browser');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get VAPID public key from server
      const vapidPublicKey = await getVapidPublicKey();

      // Setup push notifications (register SW, request permission, subscribe)
      const pushSubscription = await setupPushNotifications(vapidPublicKey);

      if (!pushSubscription) {
        throw new Error('Failed to setup push notifications');
      }

      // Send subscription to server
      await sendSubscriptionToServer(pushSubscription);

      setSubscription(pushSubscription);
      setIsSubscribed(true);
      setPermission('granted');

      console.log('Successfully subscribed to push notifications');
    } catch (err) {
      console.error('Error subscribing to push notifications:', err);
      setError(err.message || 'Failed to subscribe to push notifications');
    } finally {
      setLoading(false);
    }
  }, [isSupported, getVapidPublicKey, sendSubscriptionToServer]);

  /**
   * Unsubscribe from push notifications
   */
  const unsubscribe = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const currentSubscription = subscription || (await getPushSubscription());

      if (!currentSubscription) {
        console.log('No active subscription found');
        return;
      }

      // Unsubscribe from browser
      await unsubscribeFromPush();

      // Remove subscription from server
      await nodeApi.delete('/push/unsubscribe', {
        data: { endpoint: currentSubscription.endpoint }
      });

      setSubscription(null);
      setIsSubscribed(false);

      console.log('Successfully unsubscribed from push notifications');
    } catch (err) {
      console.error('Error unsubscribing from push notifications:', err);
      setError(err.message || 'Failed to unsubscribe from push notifications');
    } finally {
      setLoading(false);
    }
  }, [subscription]);

  /**
   * Request permission for notifications
   */
  const requestPermission = useCallback(async () => {
    if (!isSupported) {
      setError('Push notifications are not supported in this browser');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const newPermission = await requestNotificationPermission();
      setPermission(newPermission);

      if (newPermission === 'granted') {
        // Auto-subscribe after granting permission
        await subscribe();
      }
    } catch (err) {
      console.error('Error requesting notification permission:', err);
      setError(err.message || 'Failed to request notification permission');
    } finally {
      setLoading(false);
    }
  }, [isSupported, subscribe]);

  /**
   * Send a test notification
   */
  const sendTestNotification = useCallback(async (title, body) => {
    setLoading(true);
    setError(null);

    try {
      await nodeApi.post('/push/test', {
        type: 'chat',
        title: title || 'Test Notification',
        body: body || 'This is a test notification from Nimonspedia'
      });

      console.log('Test notification sent successfully');
    } catch (err) {
      console.error('Error sending test notification:', err);
      setError(err.message || 'Failed to send test notification');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Check current subscription status on mount
   */
  useEffect(() => {
    const checkSubscription = async () => {
      if (!isSupported) return;

      try {
        const currentSubscription = await getPushSubscription();

        if (currentSubscription) {
          setSubscription(currentSubscription);
          setIsSubscribed(true);
        }
      } catch (err) {
        console.error('Error checking subscription:', err);
      }
    };

    checkSubscription();
  }, [isSupported]);

  /**
   * Listen for permission changes
   */
  useEffect(() => {
    if (!isSupported) return;

    const handlePermissionChange = () => {
      const newPermission = getNotificationPermission();
      setPermission(newPermission);

      if (newPermission === 'denied') {
        setIsSubscribed(false);
        setSubscription(null);
      }
    };

    // Check permission periodically (since there's no native event for this)
    const interval = setInterval(handlePermissionChange, 5000);

    return () => clearInterval(interval);
  }, [isSupported]);

  return {
    isSupported,
    permission,
    isSubscribed,
    subscription,
    loading,
    error,
    subscribe,
    unsubscribe,
    requestPermission,
    sendTestNotification
  };
};

export default usePushNotification;
