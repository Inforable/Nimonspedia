import React, { useEffect, useState, useCallback } from 'react';
import { apiNode } from '../api/axios';
import { useToast } from '../context/ToastContext';
import AuctionCard from '../components/auction/AuctionCard';
import { AuctionGridSkeleton } from '../components/auction/AuctionCardSkeleton';
import Pagination from '../components/common/Pagination';
import useDebounce from '../hooks/useDebounce';
import useSocket from '../hooks/useSocket';
import usePagination from '../hooks/usePagination';
import {
  SearchIcon,
  GavelIcon,
  ClockIcon,
  AlertIcon,
  CheckIcon,
  EmptyIcon,
  ArrowLeftIcon
} from '../components/icons';

const AuctionList = () => {
  // State management
  const [activeTab, setActiveTab] = useState('active'); // 'active' or 'scheduled'
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Pagination state
  const [total, setTotal] = useState(0);
  const limit = 12; // Items per page
  const pagination = usePagination(total, limit);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  // WebSocket connection
  const { socket, isConnected, connectionError } = useSocket();
  
  // Toast notifications
  const { error: showErrorToast, info: showInfoToast } = useToast();

  // Fetch auctions from API
  const fetchAuctions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiNode.get('/auctions', {
        params: {
          status: activeTab,
          page: pagination.currentPage,
          limit: limit,
          search: debouncedSearchQuery,
        },
      });

      if (response.data.success) {
        setAuctions(response.data.data);
        setTotal(response.data.meta.total);
      }
    } catch (err) {
      console.error('Error fetching auctions:', err);
      const errorMsg = 'Gagal memuat data lelang. Silakan coba lagi.';
      setError(errorMsg);
      showErrorToast(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [activeTab, pagination.currentPage, debouncedSearchQuery, limit, showErrorToast]);

  // Initial fetch and refetch on dependencies change
  useEffect(() => {
    fetchAuctions();
  }, [fetchAuctions]);

  // Reset to page 1 when tab or search changes
  useEffect(() => {
    pagination.goToFirstPage();
  }, [activeTab, debouncedSearchQuery]);

  // WebSocket event listeners for real-time updates
  useEffect(() => {
    if (!socket) return;

    // Listen for auction status changes (scheduled -> active)
    socket.on('auction_started', (data) => {
      console.log('Auction started:', data);
      showInfoToast(`Lelang "${data.product_name || 'Produk'}" telah dimulai!`);
      
      // Optimistic UI update: Move auction from scheduled to active
      setAuctions((prevAuctions) => {
        const updatedAuction = prevAuctions.find((a) => a.auctionId === data.auction_id);
        
        if (updatedAuction && activeTab === 'scheduled') {
          // Remove from scheduled tab
          return prevAuctions.filter((a) => a.auctionId !== data.auction_id);
        } else if (activeTab === 'active') {
          // Refetch to get the new auction in active tab
          fetchAuctions();
        }
        
        return prevAuctions;
      });
    });

    // Listen for auction status changes (active -> ended)
    socket.on('auction_ended', (data) => {
      console.log(' Auction ended:', data);
      showInfoToast(`Lelang "${data.product_name || 'Produk'}" telah berakhir!`);
      
      // Remove ended auction from list
      setAuctions((prevAuctions) =>
        prevAuctions.filter((a) => a.auctionId !== data.auction_id)
      );
    });

    // Listen for bid updates
    socket.on('bid_update', (data) => {
      console.log(' Bid update received:', data);
      
      // Optimistic update: Update the specific auction with new bid data
      setAuctions((prevAuctions) =>
        prevAuctions.map((auction) =>
          auction.auctionId === data.auction_id
            ? {
                ...auction,
                currentPrice: data.new_price,
                endTime: data.new_end_time,
                totalBids: data.total_bids || auction.totalBids + 1,
              }
            : auction
        )
      );
    });

    // Cleanup listeners on unmount
    return () => {
      socket.off('auction_started');
      socket.off('auction_ended');
      socket.off('bid_update');
    };
  }, [socket, activeTab, fetchAuctions]);

  // Handle tab change
  const handleTabChange = (tab) => {
    setActiveTab(tab);
  };

  // Handle search input
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  return (
    <div className="min-h-screen bg-[#F0F3F7] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
             <button
               onClick={() => window.location.href = '/dashboard'}
               className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
               title="Kembali ke Dashboard"
             >
               <ArrowLeftIcon />
             </button>
             <div className="p-2 bg-green-50 rounded-lg text-[#03AC0E]">
                <GavelIcon />
             </div>
             <h1 className="text-2xl font-bold text-gray-800">Lelang Produk</h1>
          </div>
          <p className="text-gray-500 text-sm ml-11">
            Temukan produk lelang terbaik dan menangkan dengan harga spesial!
          </p>
        </div>

        {/* WebSocket Connection Status */}
        {connectionError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-lg flex items-center gap-3 text-sm font-medium">
            <AlertIcon />
            <span>Koneksi real-time error: {connectionError}</span>
          </div>
        )}
        {isConnected && (
          <div className="mb-6 p-4 bg-green-50 border border-green-100 text-[#03AC0E] rounded-lg flex items-center gap-3 text-sm font-medium shadow-sm">
            <CheckIcon />
            <span>Terhubung dengan server real-time</span>
          </div>
        )}

        {/* Controls Container */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 mb-6 sticky top-4 z-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Tabs */}
                <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg self-start">
                  <button
                    onClick={() => handleTabChange('active')}
                    className={`px-4 py-2 text-sm font-bold rounded-md transition-all duration-200 flex items-center gap-2 ${
                      activeTab === 'active'
                        ? 'bg-white text-[#03AC0E] shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${activeTab === 'active' ? 'bg-[#03AC0E] animate-pulse' : 'bg-gray-400'}`}></span>
                    Lelang Aktif
                  </button>
                  <button
                    onClick={() => handleTabChange('scheduled')}
                    className={`px-4 py-2 text-sm font-bold rounded-md transition-all duration-200 flex items-center gap-2 ${
                      activeTab === 'scheduled'
                        ? 'bg-white text-[#03AC0E] shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ClockIcon />
                    Akan Datang
                  </button>
                </div>

                {/* Search Bar */}
                <div className="relative w-full md:w-96">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <SearchIcon />
                  </div>
                  <input
                    type="text"
                    placeholder="Cari produk atau toko..."
                    value={searchQuery}
                    onChange={handleSearchChange}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#03AC0E] focus:border-transparent text-sm transition-all"
                  />
                </div>
            </div>
            
            {debouncedSearchQuery && (
                <div className="mt-3 text-xs text-gray-500 flex items-center gap-1">
                  Hasil pencarian untuk: <span className="font-bold text-gray-800">"{debouncedSearchQuery}"</span>
                </div>
            )}
        </div>

        {/* Results Count */}
        <div className="mb-4 text-sm text-gray-500 font-medium px-1">
          Menampilkan <span className="font-bold text-gray-800">{auctions.length}</span> dari {total} lelang
        </div>

        {/* Loading State */}
        {loading && (
          <AuctionGridSkeleton count={limit} />
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="text-center py-20 bg-white rounded-lg border border-gray-100 shadow-sm">
            <div className="text-red-500 mb-4 flex justify-center"><AlertIcon /></div>
            <p className="text-gray-800 font-medium mb-4">{error}</p>
            <button
              onClick={fetchAuctions}
              className="px-6 py-2 bg-[#03AC0E] text-white font-bold rounded-lg hover:bg-[#02920C] transition-colors shadow-md shadow-green-100"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && auctions.length === 0 && (
          <div className="text-center py-20 bg-white rounded-lg border border-gray-100 shadow-sm">
            <div className="flex justify-center mb-4"><EmptyIcon /></div>
            <p className="text-gray-500 font-medium">
              {debouncedSearchQuery
                ? 'Tidak ada lelang yang sesuai dengan pencarian Anda.'
                : `Belum ada lelang ${activeTab === 'active' ? 'aktif' : 'yang dijadwalkan'} saat ini.`}
            </p>
          </div>
        )}

        {/* Auction Grid */}
        {!loading && !error && auctions.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {auctions.map((auction) => (
                <AuctionCard key={auction.auctionId} auction={auction} />
              ))}
            </div>

            {/* Pagination */}
            <div className="mt-8 flex justify-center">
                <Pagination {...pagination} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AuctionList;