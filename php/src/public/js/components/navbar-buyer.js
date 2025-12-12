document.addEventListener('DOMContentLoaded', function() {

    // dropdown user navbar
    const userWrapper = document.querySelector('.navbar-user-wrapper');
    const userDropdownToggle = document.getElementById('userDropdownToggle');
    const userDropdownMenu = document.getElementById('userDropdownMenu');

    if (userDropdownToggle && userDropdownMenu) {
        userDropdownToggle.addEventListener('click', function(event) {
            event.stopPropagation();
            userDropdownMenu.classList.toggle('show');
        });
    }

    // close dropdown
    document.addEventListener('click', function(event) {
        if (userWrapper && !userWrapper.contains(event.target) && userDropdownMenu) {
            userDropdownMenu.classList.remove('show');
        }
    });

    // Notification button handler
    const notificationBtn = document.getElementById('notificationBtn');
    if (notificationBtn) {
        notificationBtn.addEventListener('click', async function(event) {
            event.stopPropagation();
            await requestNotificationPermission();
        });
    }

    // Auto refresh balance saat page focus kembali
    window.addEventListener('focus', function() {
        refreshBalance();
    });

    // Initial balance refresh setelah 1 detik (untuk memastikan DOM ready)
    setTimeout(refreshBalance, 1000);

    // Initialize chat unread count
    initializeChatUnreadCount();

});

// Function untuk request notification permission
async function requestNotificationPermission() {
    if (!('Notification' in window)) {
        alert('Browser Anda tidak mendukung notifikasi push.');
        return;
    }

    if (!('serviceWorker' in navigator)) {
        alert('Browser Anda tidak mendukung Service Worker untuk push notifications.');
        return;
    }

    try {
        const permission = await Notification.requestPermission();
        
        if (permission === 'granted') {
            console.log('Notification permission granted');
            
            // Register service worker
            const registration = await navigator.serviceWorker.register('/sw.js');
            console.log('Service Worker registered');

            // Get VAPID public key
            const response = await fetch('/api/node/notifications/public-key');
            const data = await response.json();
            
            if (!data.success) {
                throw new Error('Failed to get VAPID public key');
            }

            const publicKey = data.data.publicKey;
            
            // Subscribe to push
            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(publicKey)
            });

            // Send subscription to server
            const subResponse = await fetch('/api/node/push/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    endpoint: subscription.endpoint,
                    keys: {
                        p256dh: arrayBufferToBase64(subscription.getKey('p256dh')),
                        auth: arrayBufferToBase64(subscription.getKey('auth'))
                    }
                })
            });

            const subData = await subResponse.json();
            
            if (subData.success) {
                alert('Notifikasi push berhasil diaktifkan!');
                updateNotificationBadge();
            } else {
                throw new Error(subData.message || 'Failed to subscribe');
            }
            
        } else if (permission === 'denied') {
            alert('Anda menolak izin notifikasi. Silakan aktifkan di pengaturan browser Anda.');
        }
    } catch (error) {
        console.error('Error enabling notifications:', error);
        alert('Gagal mengaktifkan notifikasi: ' + error.message);
    }
}

// Helper functions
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

function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
}

function updateNotificationBadge() {
    const badge = document.getElementById('notification-badge');
    if (badge && 'Notification' in window && Notification.permission === 'granted') {
        badge.style.display = 'flex';
        badge.textContent = '✓';
        badge.style.background = '#03AC0E';
    }
}

// Check notification status on load
setTimeout(() => {
    if ('Notification' in window && Notification.permission === 'granted') {
        updateNotificationBadge();
    }
}, 500);

// Global function untuk update balance di navbar
function updateNavbarBalance(newBalance) {
    const balanceElement = document.getElementById('navbar-balance');
    if (balanceElement) {
        const formattedBalance = 'Rp ' + new Intl.NumberFormat('id-ID').format(newBalance);
        balanceElement.textContent = formattedBalance;

        balanceElement.classList.add('balance-updated');
        setTimeout(() => {
            balanceElement.classList.remove('balance-updated');
        }, 1000);
    }
}

// Function untuk fetch current balance dari server
function refreshBalance() {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/user/balance', true);
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    xhr.setRequestHeader('Accept', 'application/json');

    xhr.onload = function() {
        if (xhr.status >= 200 && xhr.status < 300) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success && data.data && data.data.balance !== undefined) {
                    updateNavbarBalance(data.data.balance);
                }
            } catch (e) {
                console.log('Failed to parse balance response:', e);
            }
        } else {
            console.log('Failed to refresh balance:', xhr.status);
        }
    };

    xhr.onerror = function() {
        console.log('Failed to refresh balance: Network error');
    };

    xhr.send();
}

// ============================================
// Chat Unread Count Functions
// ============================================

// Initialize chat unread count
function initializeChatUnreadCount() {
    // Fetch initial unread count
    fetchChatUnreadCount();

    // Setup WebSocket listener for real-time updates
    setupChatWebSocket();

    // Refresh unread count when window regains focus
    window.addEventListener('focus', function() {
        fetchChatUnreadCount();
    });

    // Refresh periodically (every 30 seconds as fallback)
    setInterval(fetchChatUnreadCount, 30000);
}

// Fetch chat unread count from API
function fetchChatUnreadCount() {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', '/api/node/chat/unread-count', true);
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.withCredentials = true;

    xhr.onload = function() {
        if (xhr.status >= 200 && xhr.status < 300) {
            try {
                const data = JSON.parse(xhr.responseText);
                if (data.success && data.data && data.data.unread_count !== undefined) {
                    updateChatUnreadBadge(data.data.unread_count);
                }
            } catch (e) {
                console.log('[Chat Unread] Failed to parse response:', e);
            }
        }
    };

    xhr.onerror = function() {
        console.log('[Chat Unread] Failed to fetch unread count');
    };

    xhr.send();
}

// Update chat unread badge display
function updateChatUnreadBadge(count) {
    const badge = document.getElementById('chat-unread-badge');
    if (!badge) return;

    if (count > 0) {
        badge.textContent = count > 99 ? '99+' : count;
        badge.style.display = 'flex';
    } else {
        badge.style.display = 'none';
    }
}

// Setup WebSocket for real-time chat updates
function setupChatWebSocket() {
    if (typeof io === 'undefined') {
        console.log('[Chat Unread] Socket.io not loaded, skipping WebSocket setup');
        return;
    }

    try {
        const socket = io(window.location.origin, {
            withCredentials: true,
            transports: ['websocket', 'polling']
        });

        socket.on('connect', function() {
            console.log('[Chat Unread] WebSocket connected');
        });

        // Listen for new chat messages
        socket.on('chat:new_message', function(data) {
            console.log('[Chat Unread] New message received:', data);

            // Only update if not on chat page
            const currentPath = window.location.pathname;
            if (!currentPath.startsWith('/chat')) {
                fetchChatUnreadCount();
            }
        });

        socket.on('disconnect', function() {
            console.log('[Chat Unread] WebSocket disconnected');
        });

    } catch (error) {
        console.log('[Chat Unread] Error setting up WebSocket:', error);
    }
}