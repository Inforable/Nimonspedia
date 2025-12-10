/**
 * Service Worker for Push Notifications
 * Handles push events and notification clicks
 */

const CACHE_NAME = 'nimonspedia-v1';

// Install event
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  event.waitUntil(clients.claim());
});

// Push event - Handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('Push notification received:', event);

  let notificationData = {
    title: 'Nimonspedia',
    body: 'You have a new notification',
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    data: {
      url: '/'
    }
  };

  // Parse push data if available
  if (event.data) {
    try {
      notificationData = event.data.json();
    } catch (e) {
      console.error('Error parsing push data:', e);
    }
  }

  const { title, body, icon, badge, data, actions } = notificationData;

  const options = {
    body: body || '',
    icon: icon || '/icon-192x192.png',
    badge: badge || '/badge-72x72.png',
    vibrate: [200, 100, 200],
    tag: data?.type || 'general',
    requireInteraction: false,
    data: data || {},
    actions: actions || []
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);

  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then((clientList) => {
      // Check if there's already a window/tab open
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];

        // If a window is already open, focus it and navigate
        if (client.url === new URL(urlToOpen, self.location.origin).href && 'focus' in client) {
          return client.focus();
        }
      }

      // If no window is open, open a new one
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Notification close event
self.addEventListener('notificationclose', (event) => {
  console.log('Notification closed:', event);

  // Optional: Track notification close analytics
  const notification = event.notification;
  const data = notification.data;

  // You can send analytics here if needed
});

// Fetch event - For caching strategies (optional)
self.addEventListener('fetch', (event) => {
  // For now, just let requests pass through
  // You can implement caching strategies here if needed
  return;
});

// Background sync event (optional - for offline support)
self.addEventListener('sync', (event) => {
  console.log('Background sync:', event);

  if (event.tag === 'sync-notifications') {
    event.waitUntil(syncNotifications());
  }
});

async function syncNotifications() {
  // Implement notification syncing logic here
  console.log('Syncing notifications...');
}

// Message event - Communication with the client
self.addEventListener('message', (event) => {
  console.log('Message received from client:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  // Handle other message types
  switch (event.data?.type) {
    case 'GET_VERSION':
      event.ports[0].postMessage({ version: CACHE_NAME });
      break;

    case 'CLEAR_NOTIFICATIONS':
      self.registration.getNotifications().then((notifications) => {
        notifications.forEach((notification) => notification.close());
      });
      break;

    default:
      break;
  }
});

console.log('Service Worker loaded successfully');
self.addEventListener('push', function(event) {
  const data = event.data.json();
  
  const options = {
    body: data.body,
    icon: '/icon.png',
    data: { url: data.url } // URL redirect saat diklik
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data.url) // Redirect [cite: 295]
  );
});