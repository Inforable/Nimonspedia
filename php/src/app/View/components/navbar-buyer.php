<?php
$cartCount = $cartCount ?? 0;
$currentUser = $currentUser ?? ['name' => 'User', 'balance' => 0, 'user_id' => null];
$csrfToken = $_token ?? '';

// Get user_id from session if not in $currentUser
$userId = $currentUser['user_id'] ?? $_SESSION['user_id'] ?? null;
$userName = htmlspecialchars($currentUser['name']);
$userBalance = (int)($currentUser['balance']);

// Feature flags - passed from controller
$featureFlags = $featureFlags ?? [];
$auctionEnabled = $featureFlags['auction_enabled'] ?? true;
$chatEnabled = $featureFlags['chat_enabled'] ?? true;
$checkoutEnabled = $featureFlags['checkout_enabled'] ?? true;
?>

<nav class="navbar-base">
    <div class="navbar-container">
        <!-- logo / brand -->
        <a href="/" class="navbar-brand">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40" fill="none" class="navbar-logo">
                <circle cx="20" cy="20" r="18" fill="#10B981"/>
                <path d="M20 10L28 15V25L20 30L12 25V15L20 10Z" fill="white"/>
                <path d="M20 10V20M12 15L20 20L28 15" stroke="#10B981" stroke-width="1.5"/>
            </svg>
            <span class="navbar-brand-text">
                Nimonspedia
            </span>
        </a>

        <!-- navigation links -->
        <div class="navbar-links">
            <a href="/" class="navbar-link">Beranda</a>
            <?php if ($auctionEnabled): ?>
            <a href="/auction" class="navbar-link">Lelang</a>
            <?php endif; ?>
            <?php if ($chatEnabled): ?>
            <a href="/chat" class="navbar-link" style="position: relative;">
                Chat
                <span class="chat-unread-badge" id="chat-unread-badge" style="display: none; position: absolute; top: -8px; right: -10px; background: #EF4444; color: white; border-radius: 50%; min-width: 18px; height: 18px; padding: 0 5px; font-size: 11px; font-weight: 600; display: flex; align-items: center; justify-content: center;">0</span>
            </a>
            <?php endif; ?>
        </div>

        <!-- navbar actions -->
        <div class="navbar-actions">
            <!-- cart button -->
            <?php if ($checkoutEnabled): ?>
            <a href="/cart" class="navbar-cart">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="8" cy="21" r="1"/>
                    <circle cx="19" cy="21" r="1"/>
                    <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
                </svg>
                <span class="cart-badge" id="cart-badge" style="<?= $cartCount > 0 ? 'display: flex;' : 'display: none;' ?>">
                    <?= min($cartCount, 99) ?>
                </span>
            </a>
            <?php endif; ?>

            <!-- notification button -->
            <button class="navbar-notification" id="notificationBtn" style="position: relative; background: none; border: none; cursor: pointer; padding: 8px; color: #374151; transition: color 0.2s;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
                <span class="notification-badge" id="notification-badge" style="display: none; position: absolute; top: 4px; right: 4px; background: #EF4444; color: white; border-radius: 50%; width: 18px; height: 18px; font-size: 11px; font-weight: 600; display: flex; align-items: center; justify-content: center;">0</span>
            </button>

            <!-- balance display -->
            <button class="navbar-balance" id="openTopUpModalBtn" onclick="openTopupModal()">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 6px;">
                    <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/>
                    <path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/>
                    <path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>
                </svg>
                <span class="balance-label">Saldo:</span>
                <span class="balance-amount" id="navbar-balance">Rp <?= number_format($userBalance, 0, ',', '.') ?></span>
            </button>

            <!-- user dropdown -->
            <div class="navbar-user-wrapper">
                <button class="navbar-user" id="userDropdownToggle">
                    <div class="user-avatar">
                        <?= strtoupper(substr($currentUser['name'] ?? 'U', 0, 1)) ?>
                    </div>
                    <span class="user-name"><?= htmlspecialchars($currentUser['name'] ?? 'User') ?></span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="dropdown-icon">
                        <polyline points="6 9 12 15 18 9"/>
                    </svg>
                </button>

                <!-- dropdown menu -->
                <div id="userDropdownMenu" class="user-dropdown" style="display: none;">
                    <a href="/profile" class="dropdown-item">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                            <circle cx="12" cy="7" r="4"/>
                        </svg>
                        <span>Profil</span>
                    </a>
                    <a href="/orders" class="dropdown-item">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                            <line x1="3" y1="6" x2="21" y2="6"/>
                            <path d="M16 10a4 4 0 0 1-8 0"/>
                        </svg>
                        <span>Riwayat Pesanan</span>
                    </a>
                    <a href="/chat" class="dropdown-item">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                        </svg>
                        <span>Chat</span>
                    </a>
                    <div class="dropdown-divider"></div>
                    <form action="/logout" method="POST" style="width: 100%;" id="logoutForm">
                        <input type="hidden" name="_token" value="<?php echo $_SESSION['csrf_token'] ?? ''; ?>">
                        <button type="submit" class="dropdown-item logout-btn">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                                <polyline points="16 17 21 12 16 7"/>
                                <line x1="21" y1="12" x2="9" y2="12"/>
                            </svg>
                            <span>Keluar</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    </div>
</nav>

<?php 
include __DIR__ . '/topup-modal.php';
?>

<script>
    // Define CSRF token for topup modal
    const csrfToken = '<?php echo $_token ?? ''; ?>';

    // Logout Handler - Clear localStorage
    document.addEventListener('DOMContentLoaded', function() {
        const logoutForm = document.getElementById('logoutForm');
        if (logoutForm) {
            logoutForm.addEventListener('submit', function(e) {
                // Clear admin token jika ada (buyer/seller tidak menggunakan JWT)
                localStorage.removeItem('admin_token');

                console.log('[Navbar Buyer] Cleared localStorage on logout');

                // Dispatch event to notify other components
                window.dispatchEvent(new CustomEvent('userDataChanged', {
                    detail: { user: null }
                }));

                // Allow form submission to proceed
            });
        }
    });
</script>