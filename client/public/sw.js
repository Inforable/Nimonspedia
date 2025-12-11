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

// Handle incoming push notifications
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

    // Default fallback values
    const { title, body, icon, badge, data, actions } = notificationData;

    const options = {
        body: body || '',
        icon: icon || '/icon-192x192.png',
        badge: badge || '/badge-72x72.png',
        vibrate: [200, 100, 200],
        tag: data?.type || 'general',
        requireInteraction: false,
        data: data || {}, // Data ini berisi URL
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

    // Ambil URL yang dikirim dari payload Node.js
    const urlToOpen = event.notification.data?.url || '/';

    event.waitUntil(
        clients.matchAll({
            type: 'window',
            includeUncontrolled: true
        }).then((clientList) => {
            // Cari apakah tab aplikasi sudah terbuka
            for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];

                // Jika sudah terbuka di URL yang sama, fokuskan tab itu
                if (client.url === new URL(urlToOpen, self.location.origin).href && 'focus' in client) {
                    return client.focus();
                }
            }

            // Jika tidak ada tab yang terbuka, buka tab baru
            if (clients.openWindow) {
                return clients.openWindow(urlToOpen);
            }
        })
    );
});

// Notification close event
self.addEventListener('notificationclose', (event) => {
    console.log('Notification closed:', event);
    // Logic opsional untuk tracking/analytics (in future)
});

// Fetch event
self.addEventListener('fetch', (event) => {
    return;
});

// Message event from client
self.addEventListener('message', (event) => {
    console.log('Message received from client:', event.data);

    switch (event.data?.type) {
        case 'CLEAR_NOTIFICATIONS':
            self.registration.getNotifications().then((notifications) => {
                notifications.forEach((notification) => notification.close());
            });
            break;
        // Add more message types as needed
        default:
            break;
    }
});

console.log('Service Worker loaded successfully');