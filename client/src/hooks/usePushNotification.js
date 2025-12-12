import { useState, useEffect, useCallback } from 'react';
import { apiNode } from '../api/axios';
import {
  setupPushNotifications,
  getNotificationPermission,
  requestNotificationPermission,
  getPushSubscription,
  unsubscribeFromPush,
  isNotificationSupported,
  isPushSupported
} from '../utils/pushNotificationUtils';

export const usePushNotification = () => {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState('default');
  const [subscription, setSubscription] = useState(null);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const supported = isNotificationSupported() && isPushSupported();
    setIsSupported(supported);

    if (supported) {
      const currentPermission = getNotificationPermission();
      setPermission(currentPermission);
    }
  }, []);

  const getVapidPublicKey = useCallback(async () => {
    try {
      const response = await apiNode.get('/notifications/public-key');
      return response.data.data.publicKey;
    } catch (err) {
      throw new Error('Failed to get VAPID public key');
    }
  }, []);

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

      await apiNode.post('/notifications/subscribe', subscriptionData);
    } catch (err) {
      throw err;
    }
  }, []);

  const subscribe = useCallback(async () => {
    if (!isSupported) {
      setError('Push notifications are not supported in this browser');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const vapidPublicKey = await getVapidPublicKey();

      const pushSubscription = await setupPushNotifications(vapidPublicKey);

      if (!pushSubscription) {
        throw new Error('Failed to setup push notifications');
      }

      await sendSubscriptionToServer(pushSubscription);

      setSubscription(pushSubscription);
      setIsSubscribed(true);
      setPermission('granted');

    } catch (err) {
      setError(err.message || 'Failed to subscribe to push notifications');
    } finally {
      setLoading(false);
    }
  }, [isSupported, getVapidPublicKey, sendSubscriptionToServer]);

  const unsubscribe = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const currentSubscription = subscription || (await getPushSubscription());

      if (!currentSubscription) {
        return;
      }

      await unsubscribeFromPush();

      await apiNode.delete('/notifications/unsubscribe', {
        data: { endpoint: currentSubscription.endpoint }
      });

      setSubscription(null);
      setIsSubscribed(false);

    } catch (err) {
      setError(err.message || 'Failed to unsubscribe from push notifications');
    } finally {
      setLoading(false);
    }
  }, [subscription]);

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
        await subscribe();
      }
    } catch (err) {
      setError(err.message || 'Failed to request notification permission');
    } finally {
      setLoading(false);
    }
  }, [isSupported, subscribe]);

  const sendTestNotification = useCallback(async (title, body) => {
    setLoading(true);
    setError(null);

    try {
      await apiNode.post('/notifications/test', {
        type: 'chat',
        title: title || 'Test Notification',
        body: body || 'This is a test notification from Nimonspedia'
      });

    } catch (err) {
      setError(err.message || 'Failed to send test notification');
    } finally {
      setLoading(false);
    }
  }, []);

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
      }
    };

    checkSubscription();
  }, [isSupported]);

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
