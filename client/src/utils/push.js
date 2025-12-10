import { apiNode } from '../api/axios.js';

const VAPID_PUBLIC_KEY = "BFaaw9ynsM7iROBP0iYnzhMRX6UNnB3cz0AOzJXLs8dGnvXsfbB7FqArZkiQ-vwIxbHNnIPuM9x92DWg8t7KKsM";

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function checkAndSubscribe(userId) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.log("Push not supported");
    return;
  }

  // 2. Cek Status Izin Saat Ini
  const permission = Notification.permission;

  if (permission === 'denied') {
    console.warn("User memblokir notifikasi.");
    return; 
  }
  
  const registration = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    try {
        subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        });
    } catch (e) {
        console.log("User menutup popup / menolak");
        return;
    }
  }

  if (subscription) {
      await apiNode.post('/notifications/subscribe', {
          subscription: subscription,
          userId: userId 
      });
      console.log("Push Subscription synced!");
  }
}