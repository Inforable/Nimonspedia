<?php
// Notification preferences passed from controller
$notificationPreferences = $notificationPreferences ?? ['chat' => true, 'auction' => true, 'order' => true];
$notifChat = $notificationPreferences['chat'];
$notifAuction = $notificationPreferences['auction'];
$notifOrder = $notificationPreferences['order'];
?>

<div class="profile-box">
    <h2>Pengaturan Notifikasi Push</h2>
    <p style="color: #666; font-size: 0.9rem; margin: 0 0 1.5rem 0; padding: 0 1.5rem;">
        Kelola preferensi notifikasi push untuk mendapatkan update penting langsung di perangkat Anda.
    </p>
    
    <form id="notification-settings-form" style="padding: 0 1.5rem 1.5rem;">
        <div id="notif-message" style="margin-bottom: 1rem; display: none; padding: 12px; border-radius: 8px;"></div>
        
        <!-- Chat Notifications -->
        <div class="input-group">
            <label style="display: flex; align-items: start; cursor: pointer; margin-bottom: 0;">
                <input 
                    type="checkbox" 
                    name="chat" 
                    id="notif_chat"
                    <?= $notifChat ? 'checked' : '' ?>
                    style="margin-right: 12px; margin-top: 4px; width: 18px; height: 18px; cursor: pointer;"
                >
                <div style="flex: 1;">
                    <div style="font-weight: 500; color: #333; margin-bottom: 4px;">Notifikasi Chat</div>
                    <div style="font-size: 0.85rem; color: #666; font-weight: normal;">
                        Terima notifikasi ketika ada pesan baru dari seller atau buyer
                    </div>
                </div>
            </label>
        </div>
        
        <!-- Auction Notifications -->
        <div class="input-group">
            <label style="display: flex; align-items: start; cursor: pointer; margin-bottom: 0;">
                <input 
                    type="checkbox" 
                    name="auction" 
                    id="notif_auction"
                    <?= $notifAuction ? 'checked' : '' ?>
                    style="margin-right: 12px; margin-top: 4px; width: 18px; height: 18px; cursor: pointer;"
                >
                <div style="flex: 1;">
                    <div style="font-weight: 500; color: #333; margin-bottom: 4px;">Notifikasi Lelang</div>
                    <div style="font-size: 0.85rem; color: #666; font-weight: normal;">
                        Terima notifikasi tentang status lelang, penawar baru, dan hasil lelang
                    </div>
                </div>
            </label>
        </div>
        
        <!-- Order Notifications -->
        <div class="input-group">
            <label style="display: flex; align-items: start; cursor: pointer; margin-bottom: 0;">
                <input 
                    type="checkbox" 
                    name="order" 
                    id="notif_order"
                    <?= $notifOrder ? 'checked' : '' ?>
                    style="margin-right: 12px; margin-top: 4px; width: 18px; height: 18px; cursor: pointer;"
                >
                <div style="flex: 1;">
                    <div style="font-weight: 500; color: #333; margin-bottom: 4px;">Notifikasi Pesanan</div>
                    <div style="font-size: 0.85rem; color: #666; font-weight: normal;">
                        Terima notifikasi tentang status pesanan, pembayaran, dan pengiriman
                    </div>
                </div>
            </label>
        </div>
        
        <button type="submit" class="btn-submit" style="margin-top: 1.5rem;">
            Simpan Pengaturan Notifikasi
        </button>
    </form>
</div>

<script>
document.getElementById('notification-settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const messageDiv = document.getElementById('notif-message');
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    
    // Get checkbox values
    const preferences = {
        chat: document.getElementById('notif_chat').checked,
        auction: document.getElementById('notif_auction').checked,
        order: document.getElementById('notif_order').checked
    };
    
    // Disable submit button
    submitBtn.disabled = true;
    submitBtn.textContent = 'Menyimpan...';
    
    try {
        const response = await fetch('/api/node/push/preferences', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(preferences)
        });
        
        const data = await response.json();
        
        if (data.success) {
            messageDiv.style.display = 'block';
            messageDiv.style.backgroundColor = '#d4edda';
            messageDiv.style.color = '#155724';
            messageDiv.style.border = '1px solid #c3e6cb';
            messageDiv.innerHTML = '<strong>Berhasil!</strong> Pengaturan notifikasi telah disimpan.';
            
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 3000);
        } else {
            throw new Error(data.message || 'Gagal menyimpan pengaturan');
        }
    } catch (error) {
        messageDiv.style.display = 'block';
        messageDiv.style.backgroundColor = '#f8d7da';
        messageDiv.style.color = '#721c24';
        messageDiv.style.border = '1px solid #f5c6cb';
        messageDiv.innerHTML = '<strong>Error!</strong> ' + error.message;
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
});
</script>
