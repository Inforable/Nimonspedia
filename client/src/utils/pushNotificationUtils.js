import { apiNode } from '../api/axios.js';

// Convert VAPID key dari base64 ke Uint8Array
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray;
}

export function isServiceWorkerSupported() {
    return 'serviceWorker' in navigator;
}

export function isPushSupported() {
    return 'PushManager' in window;
}

export function isNotificationSupported() {
    return 'Notification' in window;
}

export function getNotificationPermission() {
    if (!isNotificationSupported()) {
        return 'denied';
    }
    return Notification.permission;
}

// Request notification permission from user
export async function requestNotificationPermission() {
    if (!isNotificationSupported()) {
        throw new Error('Notifications are not supported in this browser');
    }
    return await Notification.requestPermission();
}

// Register the service worker
export async function registerServiceWorker() {
    if (!isServiceWorkerSupported()) {
        throw new Error('Service Workers are not supported in this browser');
    }

    const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
    });

    // Wait for service worker to be ready
    await navigator.serviceWorker.ready;
    return registration;
}

// Subscribe to push notifications
export async function subscribeToPush(vapidPublicKey) {
    if (!isPushSupported()) {
        throw new Error('Push notifications are not supported in this browser');
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    if (subscription) {
        return subscription;
    }

    const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);

    subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
    });

    return subscription;
}

// Unsubscribe from push notifications
export async function unsubscribeFromPush() {
    if (!isPushSupported()) {
        return false;
    }

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
        // Hapus subscription di browser
        const success = await subscription.unsubscribe();
        
        // Kirim sinyal ke backend untuk menghapus di DB
        if (success) {
            try {
                await apiNode.delete('/notifications/unsubscribe', {
                    data: { endpoint: subscription.endpoint }
                });
                console.log('Unsubscription successful on browser and API.');
            } catch (error) {
                console.error('Failed to sync unsubscribe with API:', error);
            }
        }
        return success;
    }
    return false;
}

// Get current push subscription
export async function getPushSubscription() {
    if (!isPushSupported()) {
        return null;
    }

    const registration = await navigator.serviceWorker.ready;
    return await registration.pushManager.getSubscription();
}

// Setup push notifications (register SW + subscribe + send to server)
export async function setupPushNotifications(vapidPublicKey) {
    try {
        // Register Service Worker
        await registerServiceWorker();

        // Request Permission
        const permission = await requestNotificationPermission();
        if (permission !== 'granted') {
            console.log('Notification permission denied');
            return null;
        }

        // Subscribe to Push
        const subscription = await subscribeToPush(vapidPublicKey);

        if (subscription) {
            // Send subscription to backend
            const subscriptionData = {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: btoa(
                        String.fromCharCode.apply(
                            null,
                            new Uint8Array(subscription.getKey('p256dh'))
                        )
                    ),
                    auth: btoa(
                        String.fromCharCode.apply(
                            null,
                            new Uint8Array(subscription.getKey('auth'))
                        )
                    )
                }
            };

            await apiNode.post('/notifications/subscribe', subscriptionData);
            console.log('Push subscription synced successfully!');
            return subscription;
        }
    } catch (error) {
        console.error('Error setting up push notifications:', error);
        throw error;
    }
    return null;
}

export default {
    isServiceWorkerSupported,
    isPushSupported,
    isNotificationSupported,
    getNotificationPermission,
    requestNotificationPermission,
    registerServiceWorker,
    subscribeToPush,
    unsubscribeFromPush,
    getPushSubscription,
    setupPushNotifications
};