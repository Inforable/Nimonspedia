// =================================================================
// SELLER PRODUCTS MANAGEMENT - JAVASCRIPT
// File ini menangani halaman kelola produk seller
// =================================================================

// global variables
let currentPage = 1;
let totalPages = 1;
let filterState = {
    search: '',
    categoryId: '',
    sortBy: 'created_at',
    sortOrder: 'DESC',
    limit: 12  // Sesuai spesifikasi: 4, 8, 12, atau 20
};
let deleteProductId = null;

// =================================================================
// INISIALISASI
// =================================================================

document.addEventListener('DOMContentLoaded', function() {
    initFilterHandlers();
    loadProducts();
});

// =================================================================
// FILTER HANDLERS
// =================================================================

function initFilterHandlers() {
    // search input dengan debounce
    const searchInput = document.getElementById('searchInput');
    let searchTimeout;
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            filterState.search = this.value.trim();
            currentPage = 1;
            loadProducts();
        }, 500);
    });

    // category filter
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', function() {
            filterState.categoryId = this.value;
            currentPage = 1;
            loadProducts();
        });
    }

    // sort filter
    const sortFilter = document.getElementById('sortFilter');
    if (sortFilter) {
        sortFilter.addEventListener('change', function() {
            const value = this.value;
            if (value === 'name_asc') {
                filterState.sortBy = 'product_name';
                filterState.sortOrder = 'ASC';
            } else if (value === 'name_desc') {
                filterState.sortBy = 'product_name';
                filterState.sortOrder = 'DESC';
            } else if (value === 'price_asc') {
                filterState.sortBy = 'price';
                filterState.sortOrder = 'ASC';
            } else if (value === 'price_desc') {
                filterState.sortBy = 'price';
                filterState.sortOrder = 'DESC';
            } else if (value === 'stock_asc') {
                filterState.sortBy = 'stock';
                filterState.sortOrder = 'ASC';
            } else if (value === 'stock_desc') {
                filterState.sortBy = 'stock';
                filterState.sortOrder = 'DESC';
            } else {
                filterState.sortBy = 'created_at';
                filterState.sortOrder = 'DESC';
            }
            currentPage = 1;
            loadProducts();
        });
    }

    // limit filter
    const limitFilter = document.getElementById('limitFilter');
    if (limitFilter) {
        limitFilter.addEventListener('change', function() {
            filterState.limit = parseInt(this.value);
            currentPage = 1;
            loadProducts();
        });
    }
}

// =================================================================
// LOAD PRODUCTS
// =================================================================

async function loadProducts() {
    // show loading
    showLoadingState();

    try {
        // build query string
        const params = new URLSearchParams({
            page: currentPage,
            limit: filterState.limit,
            sort_by: filterState.sortBy,
            sort_order: filterState.sortOrder
        });

        if (filterState.search) params.append('search', filterState.search);
        if (filterState.categoryId) params.append('category_id', filterState.categoryId);

        // fetch products
        console.log('Fetching products from:', `/api/seller/products?${params.toString()}`);
        const response = await fetch(`/api/seller/products?${params.toString()}`);
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);

        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        console.log('Content-Type:', contentType);

        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('Response is not JSON:', text);
            throw new Error('Server tidak mengembalikan JSON. Response: ' + text.substring(0, 200));
        }

        const data = await response.json();
        console.log('Response data:', data);

        if (data.success) {
            console.log('Products:', data.data.products);
            console.log('Pagination:', data.data.pagination);
            renderProducts(data.data.products);
            renderPagination(data.data.pagination);
        } else {
            throw new Error(data.error || 'Gagal memuat produk');
        }

    } catch (error) {
        console.error('Error loading products:', error);
        showErrorState(error.message || 'Gagal memuat produk');
    }
}

// =================================================================
// RENDER PRODUCTS
// =================================================================

function renderProducts(products) {
    const tableBody = document.getElementById('productsTableBody');
    const emptyState = document.getElementById('emptyState');
    const loadingState = document.getElementById('loadingState');
    const productsTable = document.getElementById('productsTable');

    // hide loading
    loadingState.classList.add('hidden');
    loadingState.classList.remove('flex');

    if (!products || products.length === 0) {
        // show empty state
        productsTable.classList.add('hidden');
        emptyState.classList.remove('hidden');
        emptyState.classList.add('flex');
        return;
    }

    // show table
    emptyState.classList.add('hidden');
    productsTable.classList.remove('hidden');

    // render table rows
    tableBody.innerHTML = products.map(product => createProductRow(product)).join('');
}

function createProductRow(product) {
    const imagePath = product.main_image_path || '/asset/placeholder-product.jpg';
    const price = formatPrice(product.price);
    const status = product.stock > 0 ? 'Tersedia' : 'Habis';
    const statusClass = product.stock > 0 ? 'status-available' : 'status-out';
    const stockClass = product.stock < 10 && product.stock > 0 ? 'stock-low' : '';

    // format kategori
    let categoriesText = '-';
    if (product.categories && product.categories.length > 0) {
        categoriesText = product.categories.map(cat => cat.name).join(', ');
    }
    
    // Check auction status
    const hasAuction = product.has_active_auction || false;
    const isAuctionActive = product.auction_status === 'active';
    const auctionBadge = hasAuction ? `
        <span class="auction-badge ${isAuctionActive ? 'auction-active' : 'auction-inactive'}" 
              aria-label="${isAuctionActive ? 'Lelang sedang berlangsung' : 'Lelang dijadwalkan'}">
            ${isAuctionActive ? 'DALAM LELANG' : 'LELANG TERJADWAL'}
        </span>
    ` : '';

    return `
        <tr class="product-row">
            <td class="product-info-cell">
                <div class="product-info">
                    <div class="product-thumbnail">
                        <img
                            src="${escapeHtml(imagePath)}"
                            alt="Foto produk ${escapeHtml(product.product_name)}"
                            onerror="this.src='/asset/placeholder-product.jpg'"
                        >
                    </div>
                    <div class="product-details">
                        <h4 class="product-name">${escapeHtml(product.product_name)}</h4>
                        <p class="product-id">ID: ${product.product_id}</p>
                        ${auctionBadge}
                </div>
            </td>
            <td class="category-cell">
                <span class="category-badge">${escapeHtml(categoriesText)}</span>
            </td>
            <td class="price-cell">
                <span class="product-price">Rp ${price}</span>
            </td>
            <td class="stock-cell">
                <span class="product-stock ${stockClass}" aria-label="Stok ${product.stock} unit">${product.stock}</span>
            </td>
            <td class="status-cell">
                <span class="status-badge ${statusClass}" aria-label="Status produk ${status}">${status}</span>
            </td>
            <td class="action-cell">
                <div class="action-buttons" role="group" aria-label="Aksi produk ${escapeHtml(product.product_name)}">
                    ${hasAuction ? `
                        <button
                            class="btn-action btn-auction"
                            onclick="viewAuction(${product.product_id})"
                            aria-label="Lihat lelang produk ${escapeHtml(product.product_name)}"
                            title="Lihat detail lelang"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M9 11l3 3L22 4"/>
                                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
                            </svg>
                            <span>Lihat Lelang</span>
                        </button>
                    ` : `
                        <button
                            class="btn-action btn-start-auction"
                            onclick="showAuctionModal(${product.product_id}, '${escapeHtml(product.product_name)}', ${product.stock}, ${product.price})"
                            aria-label="Mulai lelang produk ${escapeHtml(product.product_name)}"
                            title="Mulai lelang untuk produk ini"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M6 3v12"/>
                                <circle cx="6" cy="18" r="3"/>
                                <path d="M20 3v12"/>
                                <circle cx="20" cy="18" r="3"/>
                            </svg>
                            <span>Mulai Lelang</span>
                        </button>
                    `}
                    <button
                        class="btn-action btn-edit ${hasAuction ? 'disabled' : ''}"
                        onclick="${hasAuction ? 'return false;' : `editProduct(${product.product_id})`}"
                        aria-label="Edit produk ${escapeHtml(product.product_name)}"
                        ${hasAuction ? 'disabled title="Tidak dapat mengedit produk yang sedang dalam lelang"' : ''}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                        <span>Edit</span>
                    </button>
                    <button
                        class="btn-action btn-delete ${hasAuction ? 'disabled' : ''}"
                        onclick="${hasAuction ? 'return false;' : `showDeleteModal(${product.product_id}, '${escapeHtml(product.product_name)}')`}"
                        aria-label="Hapus produk ${escapeHtml(product.product_name)}"
                        ${hasAuction ? 'disabled title="Tidak dapat menghapus produk yang sedang dalam lelang"' : ''}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 6h18"/>
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                        </svg>
                        <span>Hapus</span>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// =================================================================
// PAGINATION
// =================================================================

function renderPagination(pagination) {
    const container = document.getElementById('paginationContainer');

    if (!pagination || pagination.total_pages <= 1) {
        container.classList.add('hidden');
        return;
    }

    totalPages = pagination.total_pages;
    currentPage = pagination.current_page;

    container.classList.remove('hidden');
    container.classList.add('flex');
    container.innerHTML = `
        <div class="pagination-info" role="status" aria-live="polite">
            Halaman ${currentPage} dari ${totalPages} (Total: ${pagination.total_items} Produk)
        </div>
        <nav class="pagination-buttons" aria-label="Navigasi halaman produk" role="navigation">
            <button
                class="pagination-btn"
                onclick="changePage(${currentPage - 1})"
                aria-label="Halaman sebelumnya"
                ${currentPage <= 1 ? 'disabled aria-disabled="true"' : 'aria-disabled="false"'}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="15 18 9 12 15 6"/>
                </svg>
                <span>Sebelumnya</span>
            </button>
            <button
                class="pagination-btn"
                onclick="changePage(${currentPage + 1})"
                aria-label="Halaman selanjutnya"
                ${currentPage >= totalPages ? 'disabled aria-disabled="true"' : 'aria-disabled="false"'}
            >
                <span>Selanjutnya</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="9 18 15 12 9 6"/>
                </svg>
            </button>
        </nav>
    `;
}

function changePage(page) {
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =================================================================
// DELETE PRODUCT
// =================================================================

function showDeleteModal(productId, productName) {
    deleteProductId = productId;
    const modal = document.getElementById('deleteModal');
    const message = document.getElementById('deleteModalMessage');

    message.textContent = `Apakah Anda yakin ingin menghapus "${productName}"? Tindakan ini tidak dapat dibatalkan.`;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeDeleteModal() {
    deleteProductId = null;
    const modal = document.getElementById('deleteModal');
    modal.classList.remove('flex');
    modal.classList.add('hidden');
}

async function confirmDelete() {
    if (!deleteProductId) return;

    const confirmBtn = document.getElementById('confirmDeleteBtn');
    confirmBtn.disabled = true;

    try {
        // ambil csrf token
        const csrfResponse = await fetch('/api/csrf-token');
        const csrfData = await csrfResponse.json();
        const csrfToken = csrfData.data.token;

        // Gunakan URLSearchParams untuk mengirim data sebagai form-urlencoded
        const formData = new URLSearchParams();
        formData.append('_token', csrfToken);

        // delete product
        const response = await fetch(`/api/seller/products/delete/${deleteProductId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRF-Token': csrfToken
            },
            body: formData.toString()
        });

        const data = await response.json();

        if (data.success) {
            closeDeleteModal();
            showToast('Produk Berhasil Dihapus');
            loadProducts();
        } else {
            throw new Error(data.message || 'Gagal menghapus produk');
        }

    } catch (error) {
        console.error('Error deleting product:', error);
        showToast(error.message || 'Gagal menghapus produk', 'error');
    } finally {
        confirmBtn.disabled = false;
    }
}

// =================================================================
// EDIT PRODUCT
// =================================================================

function editProduct(productId) {
    window.location.href = `/seller/products/edit/${productId}`;
}

// =================================================================
// UI STATES
// =================================================================

function showLoadingState() {
    document.getElementById('loadingState').classList.remove('hidden');
    document.getElementById('loadingState').classList.add('flex');
    document.getElementById('emptyState').classList.add('hidden');
    document.getElementById('productsTable').classList.add('hidden');
}

function showErrorState(message = null) {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const productsTable = document.getElementById('productsTable');

    loadingState.classList.add('hidden');
    loadingState.classList.remove('flex');
    productsTable.classList.add('hidden');
    emptyState.classList.remove('hidden');
    emptyState.classList.add('flex');

    // Show error message if provided
    if (message) {
        showToast(message, 'error');
    }
}

// =================================================================
// HELPERS
// =================================================================

function formatPrice(price) {
    return new Intl.NumberFormat('id-ID').format(price);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');

    toastMessage.textContent = message;
    toast.classList.add('toast-show');

    setTimeout(() => {
        toast.classList.remove('toast-show');
    }, 3000);
}

// =================================================================
// AUCTION MANAGEMENT
// =================================================================

let currentAuctionProductId = null;

function showAuctionModal(productId, productName, stock, price) {
    currentAuctionProductId = productId;
    
    // Set product info in modal
    document.getElementById('auctionProductName').textContent = productName;
    document.getElementById('auctionProductStock').textContent = stock;
    
    // Reset form
    document.getElementById('auctionForm').reset();
    
    // Set default values
    document.getElementById('auctionStartingPrice').value = Math.floor(price * 0.8); // 80% dari harga normal
    document.getElementById('auctionMinIncrement').value = Math.max(1000, Math.floor(price * 0.05)); // 5% dari harga
    document.getElementById('auctionQuantity').max = stock;
    document.getElementById('auctionQuantity').value = 1;
    
    // Set minimum start time (1 hour from now)
    const now = new Date();
    now.setHours(now.getHours() + 1);
    const minDateTime = now.toISOString().slice(0, 16);
    document.getElementById('auctionStartTime').min = minDateTime;
    document.getElementById('auctionStartTime').value = minDateTime;
    
    // Show modal
    const modal = document.getElementById('auctionModal');
    modal.classList.add('show');
    document.body.classList.add('modal-open');
}

function closeAuctionModal() {
    const modal = document.getElementById('auctionModal');
    modal.classList.remove('show');
    document.body.classList.remove('modal-open');
    currentAuctionProductId = null;
}

async function submitAuction() {
    const startTime = document.getElementById('auctionStartTime').value;
    const quantity = parseInt(document.getElementById('auctionQuantity').value);
    const minIncrement = parseInt(document.getElementById('auctionMinIncrement').value);
    const startingPrice = parseInt(document.getElementById('auctionStartingPrice').value);
    
    // Validation
    if (!startTime || !quantity || !minIncrement || !startingPrice) {
        showToast('Mohon lengkapi semua field', 'error');
        return;
    }
    
    if (quantity < 1) {
        showToast('Kuantitas minimal 1', 'error');
        return;
    }
    
    if (startingPrice < 1000) {
        showToast('Harga awal minimal Rp 1.000', 'error');
        return;
    }
    
    if (minIncrement < 100) {
        showToast('Increment minimal Rp 100', 'error');
        return;
    }
    
    // Find submit button and disable it
    const submitBtn = document.querySelector('#auctionModal button[onclick="submitAuction()"]');
    if (submitBtn) {
        submitBtn.disabled = true;
        const span = submitBtn.querySelector('span');
        if (span) {
            span.textContent = 'Memproses...';
        }
    }
    
    try {
        // Redirect to React SPA create auction page with productId as path param
        // Pass other params as query string for form pre-fill
        window.location.href = `/auction/create/${currentAuctionProductId}?start_time=${encodeURIComponent(startTime)}&quantity=${quantity}&min_increment=${minIncrement}&starting_price=${startingPrice}`;
    } catch (error) {
        console.error('Error:', error);
        showToast('Gagal membuat lelang', 'error');
        if (submitBtn) {
            submitBtn.disabled = false;
            const span = submitBtn.querySelector('span');
            if (span) {
                span.textContent = 'Buat Lelang';
            }
        }
    }
}

function viewAuction(productId) {
    // Redirect to auction list/detail in React SPA
    // The React app will determine which auction to show
    window.location.href = `/auction?product_id=${productId}`;
}
