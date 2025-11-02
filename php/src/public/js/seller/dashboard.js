// public/js/seller-dashboard.js

document.addEventListener('DOMContentLoaded', function() {
    // Ambil elemen-elemen penting
    const editBtn = document.getElementById('editStoreInfoBtn'); // Tombol "Edit Info Toko" di header
    const editModal = document.getElementById('editStoreModal'); // Modal
    const closeModalBtn = document.getElementById('modal-close-btn'); // Tombol close modal
    const editFormContainer = document.getElementById('editStoreFormContainer'); // Kontainer form di modal
    
    // Ambil data toko saat ini dari view
    const storeNameEl = document.getElementById('store-name-display');
    const storeDescEl = document.getElementById('store-description-display');
    const storeLogoEl = document.getElementById('store-logo-preview');
    const csrfToken = document.getElementById('csrf_token_input').value; // Ambil token dari input hidden

    /**
     * Membuka modal dan mengisi form
     */
    function openEditStoreModal() {
        // Isi form dengan data terbaru
        editFormContainer.innerHTML = `
            <form id="dynamicEditStoreForm" enctype="multipart/form-data">
                <input type="hidden" name="_token" value="${escapeHtml(CSRF_TOKEN)}">
                
                <div class="form-group">
                    <label for="store_name">Nama Toko</label>
                    <input type="text" id="store_name" name="store_name" class="form-input" value="${escapeHtml(storeNameEl.textContent)}">
                    <span class="error-message" id="error-store_name"></span>
                </div>
                
                <div class="form-group">
                    <label for="store_description">Deskripsi Toko</label>
                    <textarea id="store_description" name="store_description" class="form-textarea" rows="5">${escapeHtml(storeDescEl.textContent)}</textarea>
                    <span class="error-message" id="error-store_description"></span>
                </div>
                
                <div class="form-group">
                    <label for="store_logo">Ganti Logo </label>
                    <input type="file" id="store_logo" name="store_logo" class="form-input" accept="image/jpeg, image/png, image/webp">
                    <span class="error-message" id="error-store_logo"></span>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeEditStoreModal()">Batal</button>
                    <button type="submit" class="btn btn-primary" id="saveBtn">Simpan Perubahan</button>
                </div>
            </form>
        `;
        
        // Tambahkan event listener ke form yang baru dibuat
        document.getElementById('dynamicEditStoreForm').addEventListener('submit', handleFormSubmit);
        
        editModal.classList.add('modal-open');
    }

    /**
     * Menutup modal
     */
    function closeEditStoreModal() {
        editModal.classList.remove('modal-open');
        editFormContainer.innerHTML = '<p class="placeholder-text">Form edit toko akan dimuat...</p>';
    }

    // Pasang event listener ke tombol-tombol
    if (editBtn) {
        editBtn.addEventListener('click', openEditStoreModal);
    }
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeEditStoreModal);
    }
    // Tutup modal jika klik di luar
    if (editModal) {
        editModal.addEventListener('click', function(e) {
            if (e.target === editModal) {
                closeEditStoreModal();
            }
        });
    }

    /**
     * Menangani submit form "Edit di Tempat" via AJAX (XMLHttpRequest)
     * (AC: AJAX Wajib #1)
     */
    function handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const submitBtn = document.getElementById('saveBtn');
        const formData = new FormData(form);

        // Reset error messages
        document.querySelectorAll('.error-message').forEach(el => el.textContent = '');

        // AC: Loading state
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner"></span> Menyimpan...';

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/seller/store/update', true);
        
        // Kita tidak set Content-Type, biarkan browser menentukannya untuk FormData
        xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
        
        xhr.onload = function() {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Simpan Perubahan';
            
            try {
                const response = JSON.parse(xhr.responseText);

                if (xhr.status === 422 || (xhr.status === 400 && response.data)) {
                    // --- Handle Validation Errors (400/422) ---
                    showToast('Validasi gagal, periksa input Anda.', 'error');
                    if (response.data) {
                        for (const key in response.data) {
                            const errorEl = document.getElementById(`error-${key}`);
                            if (errorEl) {
                                errorEl.textContent = response.data[key];
                            }
                        }
                    }
                } else if (xhr.status >= 200 && xhr.status < 300 && response.success) {
                    // --- Handle Success (200) ---
                    showToast(response.message, 'success');
                    
                    // Update tampilan dashboard secara real-time
                    const updatedStore = response.data;
                    storeNameEl.textContent = updatedStore.store_name;
                    storeDescEl.textContent = updatedStore.store_description;
                    if (updatedStore.store_logo_path) {
                        storeLogoEl.src = updatedStore.store_logo_path;
                    }
                    
                    closeEditStoreModal();
                } else {
                    // --- Handle Other Errors (400, 500) ---
                    showToast(response.message || 'Terjadi kesalahan.', 'error');
                }
            } catch (err) {
                showToast('Gagal memproses respons server.', 'error');
            }
        };
        
        xhr.onerror = function() {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Simpan Perubahan';
            showToast('Gagal terhubung ke server. Periksa koneksi Anda.', 'error');
        };
        
        xhr.send(formData);
    }
});


// ============================================
// HELPER FUNCTIONS (Mandiri, karena tidak ada global.js)
// ============================================

/**
 * Menampilkan toast notification (AC)
 */
function showToast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container'; // Style dari global.css
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => { toast.classList.add('show'); }, 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (container.contains(toast)) {
                container.removeChild(toast);
            }
        }, 500);
    }, 3000);
}

/**
 * Helper untuk XSS prevention (Keamanan)
 */
function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return text.toString()
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}