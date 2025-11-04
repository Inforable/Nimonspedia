function showConfirmModal() {
    console.log('showConfirmModal function called');
    const modal = document.getElementById('confirmModal');
    console.log('Modal element:', modal);
    if (modal) {
        modal.classList.add('active');
        console.log('Added active class to modal');
        Toast.info('Info', 'Periksa detail pesanan Anda sebelum melanjutkan');
    } else {
        console.error('confirmModal element not found!');
        Toast.error('Error', 'Modal tidak ditemukan');
    }
}

function closeConfirmModal() {
    document.getElementById('confirmModal').classList.remove('active');
}

function openTopUpModal() {
    document.getElementById('topupModal').classList.add('active');
}

function closeTopUpModal() {
    document.getElementById('topupModal').classList.remove('active');
    document.getElementById('topupAmount').value = '';
}

function setTopUpAmount(amount) {
    document.getElementById('topupAmount').value = amount;
}

function processTopUp() {
    const amount = parseInt(document.getElementById('topupAmount').value);

    if (!amount || amount < 10000) {
        Toast.error('Error', 'Minimal top-up Rp 10.000');
        return;
    }

    Toast.success('Top-up', 'Fitur top-up akan segera hadir! (Demo: saldo otomatis bertambah)');
    
    // Simulate top-up (in production, this would be a real payment gateway)
    setTimeout(() => {
        window.location.reload();
    }, 1500);
}

function processCheckout() {
    console.log('processCheckout() function called');
    
    const deliveryAddressField = document.getElementById('deliveryAddress');
    const enteredAddress = deliveryAddressField ? deliveryAddressField.value.trim() : '';
    const finalAddress = enteredAddress || DEFAULT_ADDRESS;
    
    console.log('Delivery address field value:', enteredAddress);
    console.log('DEFAULT_ADDRESS:', DEFAULT_ADDRESS);
    console.log('Final address to use:', finalAddress);
    console.log('CSRF_TOKEN:', CSRF_TOKEN);
    console.log('TOTAL_PRICE:', TOTAL_PRICE);

    // Use the final address for delivery
    const deliveryAddress = finalAddress;

    console.log('Processing checkout with address:', deliveryAddress);

    closeConfirmModal();
    showLoading();
    Toast.info('Processing', 'Memproses pembayaran...');

    const formData = new FormData();
    formData.append('delivery_address', deliveryAddress);
    formData.append('grand_total_confirmation', TOTAL_PRICE);
    formData.append('_token', CSRF_TOKEN);

    fetch('/api/checkout', {
        method: 'POST',
        headers: {
            'X-Requested-With': 'XMLHttpRequest'
        },
        body: formData
    })
    .then(response => {
        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers.get('Content-Type'));
        
        // Check if response indicates redirect to login (status 200 but HTML content)
        if (response.status === 200 && response.headers.get('Content-Type') && 
            response.headers.get('Content-Type').includes('text/html')) {
            throw new Error('Authentication required. Please login first.');
        }

        return response.text().then(text => {
            console.log('Response text:', text);
            
            // Try to parse as JSON
            try {
                return JSON.parse(text);
            } catch (e) {
                console.error('JSON Parse Error:', e);
                console.error('Response is not valid JSON:', text);
                
                // Check if it's a login page
                if (text.includes('<title>Login</title>') || text.includes('loginForm')) {
                    throw new Error('Session expired. Please login again.');
                }
                
                throw new Error('Invalid response from server. Please try again.');
            }
        });
    })
    .then(data => {
        hideLoading();
        console.log('Response data:', data);

        if (data.success) {
            Toast.success('Checkout Berhasil', data.message || 'Pesanan Anda sedang diproses.');
            
            // Update navbar balance jika ada new_balance dari server
            if (data.data && data.data.new_balance !== undefined) {
                if (typeof updateNavbarBalance === 'function') {
                    updateNavbarBalance(data.data.new_balance);
                }
            }
            
            setTimeout(() => {
                window.location.href = '/orders';
            }, 2500);
        } else {
            console.error('Checkout failed:', data.message);
            Toast.error('Checkout Gagal', data.message || 'Silakan coba lagi.');
        }
    })
    .catch(error => {
        hideLoading();
        console.error('Checkout error:', error);
        
        // Show appropriate error message
        if (error.message.includes('Authentication required') || error.message.includes('Session expired')) {
            Toast.error('Authentication Error', error.message + ' Redirecting to login...');
            setTimeout(() => {
                window.location.href = '/login';
            }, 2000);
        } else {
            Toast.error('Checkout Gagal', error.message);
        }
    });
}

function showLoading() {
    document.getElementById('loadingOverlay').classList.add('active');
}

function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('active');
}

// Toast notifications now use the global Toast component

// Close modal on outside click
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('active');
    }
}

// Add debugging for button clicks
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, setting up event listeners');
    
    // Debug: check if the button exists
    const confirmButton = document.querySelector('.btn-confirm');
    if (confirmButton) {
        console.log('Confirm button found:', confirmButton);
        
        // Add additional event listener as backup
        confirmButton.addEventListener('click', function(e) {
            console.log('Confirm button clicked via event listener');
            e.preventDefault();
            processCheckout();
        });
    } else {
        console.error('Confirm button not found!');
    }
    
    // Check if all required variables are defined
    console.log('JavaScript variables check:');
    console.log('CSRF_TOKEN exists:', typeof CSRF_TOKEN !== 'undefined');
    console.log('USER_BALANCE exists:', typeof USER_BALANCE !== 'undefined');
    console.log('TOTAL_PRICE exists:', typeof TOTAL_PRICE !== 'undefined');
    console.log('DEFAULT_ADDRESS exists:', typeof DEFAULT_ADDRESS !== 'undefined');
});