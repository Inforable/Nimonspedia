import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { apiNode, apiPhp } from '../api/axios';
import { ArrowLeftIcon, GavelIcon, PackageIcon, AlertIcon } from '../components/icons';
import { formatCurrency } from '../utils/formatters';

export default function CreateAuction() {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [product, setProduct] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    startTime: '',
    quantity: 1,
    minIncrement: 5000,
    startingPrice: 0
  });

  const [formErrors, setFormErrors] = useState({});

  // Fetch user session
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Get user session
        const userRes = await apiPhp.get('/validate-session').catch(() => ({ data: { success: false } }));
        
        if (!userRes.data.success || !userRes.data.user) {
          setError('Anda harus login sebagai seller untuk membuat lelang');
          setLoading(false);
          return;
        }

        const userData = {
          id: userRes.data.user.user_id,
          name: userRes.data.user.user_name,
          email: userRes.data.user.user_email,
          role: userRes.data.user.user_role?.toLowerCase() || 'guest',
          storeId: userRes.data.user.store_id
        };

        if (userData.role !== 'seller') {
          setError('Hanya seller yang dapat membuat lelang');
          setLoading(false);
          return;
        }

        setCurrentUser(userData);

        // Fetch product details from Node.js
        const productRes = await apiNode.get(`/auctions/products/${productId}`);
        
        if (!productRes.data.success || !productRes.data.data) {
          setError('Produk tidak ditemukan');
          setLoading(false);
          return;
        }

        const productData = productRes.data.data;

        // Check if seller owns this product
        if (productData.sellerId !== userData.id) {
          setError('Anda tidak memiliki akses untuk membuat lelang produk ini');
          setLoading(false);
          return;
        }

        setProduct(productData);

        // Pre-fill form from query params (from PHP modal)
        const startTimeParam = searchParams.get('start_time');
        const quantityParam = searchParams.get('quantity');
        const minIncrementParam = searchParams.get('min_increment');
        const startingPriceParam = searchParams.get('starting_price');

        setFormData(prev => ({
          ...prev,
          startTime: startTimeParam || prev.startTime,
          quantity: quantityParam ? parseInt(quantityParam) : prev.quantity,
          minIncrement: minIncrementParam ? parseInt(minIncrementParam) : prev.minIncrement,
          startingPrice: startingPriceParam ? parseInt(startingPriceParam) : (productData.price || 0)
        }));

      } catch (err) {
        console.error('Error fetching data:', err);
        setError(err.response?.data?.message || 'Gagal memuat data. Silakan coba lagi.');
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      fetchData();
    }
  }, [productId, searchParams]);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'startTime' ? value : Number(value)
    }));
    
    // Clear error for this field
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Validate form
  const validateForm = () => {
    const errors = {};
    
    if (!formData.startTime) {
      errors.startTime = 'Waktu mulai lelang harus diisi';
    } else {
      const startDate = new Date(formData.startTime);
      const now = new Date();
      
      if (startDate <= now) {
        errors.startTime = 'Waktu mulai harus di masa depan';
      }
    }
    
    if (formData.quantity < 1) {
      errors.quantity = 'Kuantitas minimal 1';
    }
    
    if (product && formData.quantity > product.stock) {
      errors.quantity = `Kuantitas maksimal ${product.stock} (stok tersedia)`;
    }
    
    if (formData.minIncrement < 1000) {
      errors.minIncrement = 'Minimum increment minimal Rp 1.000';
    }
    
    if (formData.startingPrice < 1000) {
      errors.startingPrice = 'Harga awal minimal Rp 1.000';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    try {
      setSubmitting(true);
      setError('');
      
      // Calculate end time (start time + 24 hours by default)
      const startDate = new Date(formData.startTime);
      const endDate = new Date(startDate.getTime() + (24 * 60 * 60 * 1000));
      
      const auctionData = {
        product_id: Number(productId),
        starting_price: formData.startingPrice,
        current_price: formData.startingPrice,
        min_increment: formData.minIncrement,
        quantity: formData.quantity,
        start_time: startDate.toISOString(),
        end_time: endDate.toISOString()
      };
      
      console.log('Creating auction:', auctionData);
      
      const response = await apiNode.post('/auctions', auctionData);
      
      if (response.data.success) {
        // Redirect to auction detail page
        navigate(`/auction/${response.data.data.auctionId}`);
      } else {
        setError(response.data.message || 'Gagal membuat lelang');
      }
      
    } catch (err) {
      console.error('Error creating auction:', err);
      setError(err.response?.data?.message || 'Gagal membuat lelang. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F0F3F7] flex items-center justify-center">
        <div className="text-[#03AC0E] font-bold">Memuat...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F0F3F7] flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-sm p-6 max-w-md">
          <div className="text-red-500 flex items-center gap-2 mb-4">
            <AlertIcon /> {error}
          </div>
          <button onClick={() => window.location.href = '/dashboard'} className="text-[#03AC0E] hover:underline">
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F3F7] pb-12">
      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center">
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center gap-2 text-gray-500 hover:text-[#03AC0E] transition-colors font-semibold"
          >
            <ArrowLeftIcon /> <span>Kembali</span>
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Page Title */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-50 rounded-lg text-[#03AC0E]">
              <GavelIcon />
            </div>
            <h1 className="text-2xl font-bold text-gray-800">Buat Lelang Baru</h1>
          </div>
          <p className="text-sm text-gray-500">Isi informasi lelang untuk produk Anda</p>
        </div>

        {/* Product Info */}
        {product && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Produk yang Dilelang</h2>
            <div className="flex gap-4">
              <div className="w-24 h-24 bg-gray-100 rounded-lg overflow-hidden shrink-0">
                {product.main_image_path ? (
                  <img 
                    src={`http://localhost:8080${product.main_image_path}`} 
                    alt={product.product_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    <PackageIcon />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-800 mb-1">{product.product_name}</h3>
                <p className="text-sm text-gray-600 mb-2">{product.description}</p>
                <div className="flex gap-4 text-sm">
                  <span className="text-gray-500">Harga Normal: <span className="font-bold text-gray-800">{formatCurrency(product.price)}</span></span>
                  <span className="text-gray-500">Stok: <span className="font-bold text-gray-800">{product.stock} unit</span></span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="bg-white rounded-lg shadow-sm p-6 space-y-6">
            {error && (
              <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-3 rounded border border-red-100">
                <AlertIcon /> {error}
              </div>
            )}

            {/* Start Time */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Waktu Mulai Lelang <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                name="startTime"
                value={formData.startTime}
                onChange={handleChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#03AC0E] focus:border-transparent outline-none transition-all ${
                  formErrors.startTime ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {formErrors.startTime && (
                <p className="text-red-500 text-xs mt-1">{formErrors.startTime}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">Lelang akan otomatis berakhir 24 jam setelah mulai</p>
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Kuantitas Barang <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                min="1"
                max={product?.stock || 1}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#03AC0E] focus:border-transparent outline-none transition-all ${
                  formErrors.quantity ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {formErrors.quantity && (
                <p className="text-red-500 text-xs mt-1">{formErrors.quantity}</p>
              )}
              {product && (
                <p className="text-xs text-gray-500 mt-1">Maksimal {product.stock} unit (stok tersedia)</p>
              )}
            </div>

            {/* Starting Price */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Harga Awal <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-500 font-bold">
                  Rp
                </span>
                <input
                  type="number"
                  name="startingPrice"
                  value={formData.startingPrice}
                  onChange={handleChange}
                  min="1000"
                  step="1000"
                  className={`w-full pl-12 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#03AC0E] focus:border-transparent outline-none transition-all ${
                    formErrors.startingPrice ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
              </div>
              {formErrors.startingPrice && (
                <p className="text-red-500 text-xs mt-1">{formErrors.startingPrice}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">Harga awal lelang (minimal Rp 1.000)</p>
            </div>

            {/* Min Increment */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Minimum Increment <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-500 font-bold">
                  Rp
                </span>
                <input
                  type="number"
                  name="minIncrement"
                  value={formData.minIncrement}
                  onChange={handleChange}
                  min="1000"
                  step="1000"
                  className={`w-full pl-12 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#03AC0E] focus:border-transparent outline-none transition-all ${
                    formErrors.minIncrement ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
              </div>
              {formErrors.minIncrement && (
                <p className="text-red-500 text-xs mt-1">{formErrors.minIncrement}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">Kelipatan minimum untuk setiap bid (minimal Rp 1.000)</p>
            </div>

            {/* Submit Button */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-50 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`flex-1 py-3 font-bold rounded-lg transition-colors shadow-md flex items-center justify-center gap-2 ${
                  submitting
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-[#03AC0E] text-white hover:bg-[#02920C] active:bg-[#01790A]'
                }`}
              >
                <GavelIcon />
                {submitting ? 'Membuat Lelang...' : 'Buat Lelang'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
