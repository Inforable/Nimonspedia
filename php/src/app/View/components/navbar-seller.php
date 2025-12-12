<?php
$currentUser = $currentUser ?? ['name' => 'Seller', 'balance' => 0, 'user_id' => null];
$csrfToken = $_token ?? '';
$currentPage = $_SERVER['REQUEST_URI'] ?? '/';

// Get user_id from session if not in $currentUser
$userId = $currentUser['user_id'] ?? $_SESSION['user_id'] ?? null;
$userName = htmlspecialchars($currentUser['name']);
$userBalance = (int)($currentUser['balance']);

// Feature flags - passed from controller
$featureFlags = $featureFlags ?? [];
$auctionEnabled = $featureFlags['auction_enabled'] ?? true;
$chatEnabled = $featureFlags['chat_enabled'] ?? true;
?>

<nav class="navbar-base">
    <div class="navbar-container">
        <a href="/seller/dashboard" class="navbar-brand">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40" fill="none" class="navbar-logo">
                <circle cx="20" cy="20" r="18" fill="#10B981"/>
                <path d="M20 10L28 15V25L20 30L12 25V15L20 10Z" fill="white"/>
                <path d="M20 10V20M12 15L20 20L28 15" stroke="#10B981" stroke-width="1.5"/>
            </svg>
            <span class="navbar-brand-text">
                Nimonspedia
            </span>
        </a>

        <ul class="navbar-menu" id="navbarMenu">
            <li>
                <a href="/seller/dashboard" class="navbar-link <?= str_starts_with($currentPage, '/seller/dashboard') ? 'active' : '' ?>">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="navbar-link-icon"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
                    <span>Dashboard</span>
                </a>
            </li>
            <li>
                <a href="/seller/products" class="navbar-link <?= str_starts_with($currentPage, '/seller/products') ? 'active' : '' ?>">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="navbar-link-icon"><path d="M16.5 9.4l-9-5.19"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                    <span>Produk</span>
                </a>
            </li>
            <li>
                <a href="/seller/orders" class="navbar-link <?= str_starts_with($currentPage, '/seller/orders') ? 'active' : '' ?>">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="navbar-link-icon"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                    <span>Pesanan</span>
                </a>
            </li>
            <?php if ($auctionEnabled): ?>
            <li>
                <a href="/auction" class="navbar-link <?= str_starts_with($currentPage, '/auction') ? 'active' : '' ?>">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="navbar-link-icon"><path d="M6 3v12"/><circle cx="6" cy="18" r="3"/><path d="M20 3v12"/><circle cx="20" cy="18" r="3"/></svg>
                    <span>Lelang</span>
                </a>
            </li>
            <?php endif; ?>
            <?php if ($chatEnabled): ?>
            <li style="position: relative;">
                <a href="/chat" class="navbar-link <?= str_starts_with($currentPage, '/chat') ? 'active' : '' ?>">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="navbar-link-icon"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    <span>Chat</span>
                </a>
                <span class="chat-unread-badge" id="chat-unread-badge" style="display: none; position: absolute; top: 8px; right: 8px; background: #EF4444; color: white; border-radius: 50%; min-width: 18px; height: 18px; padding: 0 5px; font-size: 11px; font-weight: 600; display: flex; align-items: center; justify-content: center;">0</span>
            </li>
            <?php endif; ?>
        </ul>

        <div class="navbar-actions">
            <!-- notification button -->
            <button class="navbar-notification" id="notificationBtn" style="position: relative; background: none; border: none; cursor: pointer; padding: 8px; color: #374151; transition: color 0.2s;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
                <span class="notification-badge" id="notification-badge" style="display: none; position: absolute; top: 4px; right: 4px; background: #EF4444; color: white; border-radius: 50%; width: 18px; height: 18px; font-size: 11px; font-weight: 600; display: flex; align-items: center; justify-content: center;">0</span>
            </button>

            <div class="navbar-balance">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 6px;">
                    <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/>
                    <path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/>
                    <path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>
                </svg>
                <span class="balance-label">Saldo:</span>
                <span class="balance-amount" id="navbar-balance">Rp <?= number_format($userBalance, 0, ',', '.') ?></span>
            </div>

            <!-- user dropdown -->
            <div class="navbar-user-wrapper">
                <button class="navbar-user" id="userDropdownToggle">
                    <div class="user-avatar">
                        <?= strtoupper(substr($userName, 0, 1)) ?>
                    </div>
                    <span class="user-name"><?= $userName ?></span>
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
                    <a href="/chat" class="dropdown-item">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                        </svg>
                        <span>Chat</span>
                    </a>
                    <div class="dropdown-divider"></div>
                    <form action="/logout" method="POST" style="width: 100%;" id="logoutForm">
                        <input type="hidden" name="_token" value="<?= htmlspecialchars($csrfToken) ?>">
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

            <button class="navbar-toggle" id="mobileMenuToggle" aria-label="Toggle Menu">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
        </div>
    </div>
</nav>

<script>
// Navbar functionality untuk seller
document.addEventListener('DOMContentLoaded', function() {
    // ============================================
    // Mobile Menu Toggle
    // ============================================
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const navbarMenu = document.getElementById('navbarMenu');

    if (mobileMenuToggle && navbarMenu) {
        mobileMenuToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            // Toggle mobile menu visibility
            navbarMenu.classList.toggle('navbar-menu-open');
            navbarMenu.classList.toggle('active');
        });

        // Close mobile menu when clicking outside
        document.addEventListener('click', function(e) {
            if (!mobileMenuToggle.contains(e.target) && !navbarMenu.contains(e.target)) {
                navbarMenu.classList.remove('navbar-menu-open');
                navbarMenu.classList.remove('active');
            }
        });

        // Close mobile menu when clicking on a menu link
        const menuLinks = navbarMenu.querySelectorAll('.navbar-link');
        menuLinks.forEach(function(link) {
            link.addEventListener('click', function() {
                navbarMenu.classList.remove('navbar-menu-open');
                navbarMenu.classList.remove('active');
            });
        });
    }

    // ============================================
    // User Dropdown Toggle
    // ============================================
    const userDropdownToggle = document.getElementById('userDropdownToggle');
    const userDropdownMenu = document.getElementById('userDropdownMenu');

    if (userDropdownToggle && userDropdownMenu) {
        userDropdownToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            const isVisible = userDropdownMenu.style.display === 'block';
            userDropdownMenu.style.display = isVisible ? 'none' : 'block';
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', function(e) {
            if (!userDropdownToggle.contains(e.target) && !userDropdownMenu.contains(e.target)) {
                userDropdownMenu.style.display = 'none';
            }
        });
    }

    // ============================================
    // Logout Handler - Clear localStorage
    // ============================================
    const logoutForm = document.getElementById('logoutForm');
    if (logoutForm) {
        logoutForm.addEventListener('submit', function(e) {
            // Clear admin token jika ada (buyer/seller tidak menggunakan JWT)
            localStorage.removeItem('admin_token');

            console.log('[Navbar] Cleared localStorage on logout');

            // Dispatch event to notify other components
            window.dispatchEvent(new CustomEvent('userDataChanged', {
                detail: { user: null }
            }));

            // Allow form submission to proceed
        });
    }
});
</script>