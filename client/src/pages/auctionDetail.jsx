import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiNode, apiPhp } from '../api/axios';
import { useToast } from '../context/ToastContext';
import useSocket from '../hooks/useSocket';
import CountdownTimer from '../components/auction/CountdownTimer';
import ConfirmationModal from '../components/auction/ConfirmationModal';
import StatusBadge from '../components/auction/StatusBadge';
import BidHistoryTable from '../components/auction/BidHistoryTable';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  ArrowLeftIcon,
  StoreIcon,
  UsersIcon,
  ClockIcon,
  GavelIcon,
  TrophyIcon,
  AlertIcon,
  WalletIcon,
  CheckIcon
} from '../components/icons';


export default function AuctionDetail() {
  const { id } = useParams(); 
  const navigate = useNavigate();
  
  // State Data
  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [currentUser, setCurrentUser] = useState(null); 
  const [isLoading, setIsLoading] = useState(true);
  const [isBidding, setIsBidding] = useState(false);
  
  // Form State
  const [bidAmount, setBidAmount] = useState("");
  const [bidError, setBidError] = useState("");
  const [modalConfig, setModalConfig] = useState({ isOpen: false, type: 'cancel', title: '', message: '', confirmText: '', variant: 'danger' });
  
  // Toast notifications
  const { success: showSuccess, error: showError, info: showInfo } = useToast();

  // 1. Fetch Data Awal (Auction Detail + User Profile) & Sync Interval
  const fetchAuctionData = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setIsLoading(true);
      
      // Fetch auction detail and user session in parallel
      const [auctionRes, userRes] = await Promise.all([
        apiNode.get(`/auctions/${id}`),
        apiNode.get('/auth/validate-session').catch((err) => {
          console.error('Error fetching user session:', err.response?.status, err.response?.data);
          return { data: { success: false } };
        })
      ]);
      
      console.log('🔍 User Session Response:', userRes.data);
      
      // Parse user from Node.js session
      let userData = null;
      if (userRes.data.success && userRes.data.user) {
        const u = userRes.data.user;
        userData = {
          id: u.user_id || u.id,
          name: u.name,
          email: u.email,
          role: u.role?.toLowerCase() || 'guest',
          balance: u.balance || 0
        };
      }

      if (auctionRes.data.success) {
          const auctionData = auctionRes.data.data.auction;
          const bidsData = auctionRes.data.data.bids || [];
          
          console.log('🎯 Auction Data:', auctionData);
          console.log('👤 User Data:', userData);
          
          setAuction(auctionData);
          setBids(bidsData);
          if (!isBackground) setCurrentUser(userData);

          // Set initial bid amount only on first load to avoid disrupting user input
          if (!isBackground) {
              const nextMinBid = auctionData.nextBid || (Number(auctionData.currentPrice) + Number(auctionData.minIncrement || 5000));
              setBidAmount(nextMinBid.toString());
          }
      }

    } catch (error) {
      console.error("Error fetching auction data:", error);
      if (!isBackground) {
        showError('Gagal memuat data lelang. Silakan coba lagi.');
      }
    } finally {
      if (!isBackground) setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
        fetchAuctionData(false); // Initial fetch
        
        // Sync every 30 seconds
        const interval = setInterval(() => {
            console.log("🔄 Syncing auction data...");
            fetchAuctionData(true);
        }, 30000);

        return () => clearInterval(interval);
    }
  }, [id, fetchAuctionData]);

  // 2. Setup WebSocket (Socket.io)
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!socket) return;

    // Join Room
    socket.emit('join_auction', id);
    console.log(`Joined auction room: ${id}`);

    // Listen Event: Ada bid baru masuk
    const handleBidUpdate = (data) => {
        console.log("💰 Bid Update Received:", data);
        
        // Update State Auction (Harga & Waktu)
        setAuction(prev => {
            if (!prev) return prev;
            return {
                ...prev,
                currentPrice: data.new_price,
                endTime: data.new_end_time,
                winnerId: data.winner_id,
                nextBid: data.new_price + (prev.minIncrement || 5000)
            };
        });

        // Tambah Bid ke History (Paling atas)
        const newBid = {
            bid_amount: data.new_price,
            bidder_name: data.winner_name || "Seseorang",
            bid_time: new Date().toISOString(),
            bidder_id: data.winner_id
        };
        setBids(prev => [newBid, ...prev]);
        
        // Reset input bid form suggestion
        setBidAmount((data.new_price + (auction?.minIncrement || 5000)).toString());
    };

    // Listen Event: Bid Success
    const handleBidSuccess = (data) => {
        console.log(" Bid Success:", data);
        setBidError(""); // Clear any previous errors
        setIsBidding(false);
        showSuccess('Bid berhasil ditempatkan!');
    };

    // Listen Event: Bid Error
    const handleBidError = (data) => {
        console.error("Bid Error:", data);
        const errorMsg = data.message || "Bid gagal. Silakan coba lagi.";
        setBidError(errorMsg);
        setIsBidding(false);
        showError(errorMsg);
    };

    // Listen Event: Auction Ended (auto close by timer)
    const handleAuctionEnded = (data) => {
        console.log("🏁 Auction Ended:", data);
        showInfo('Lelang telah berakhir!');
        
        // Update auction status to ended
        setAuction(prev => {
            if (!prev) return prev;
            return {
                ...prev,
                status: 'ended',
                winnerId: data.winner_id,
                currentPrice: data.final_price
            };
        });
        
        // Refresh auction data to get complete winner info
        console.log("🔄 Refreshing auction data to get winner details...");
        fetchAuctionData(true);
    };

    socket.on('bid_update', handleBidUpdate);
    socket.on('bid_success', handleBidSuccess);
    socket.on('bid_error', handleBidError);
    socket.on('auction_ended', handleAuctionEnded);

    return () => {
        socket.emit('leave_auction', id);
        socket.off('bid_update', handleBidUpdate);
        socket.off('bid_success', handleBidSuccess);
        socket.off('bid_error', handleBidError);
        socket.off('auction_ended', handleAuctionEnded);
        console.log(`Left auction room: ${id}`);
    };
  }, [socket, id, auction?.minIncrement]);

  // Logic: Validasi & Handler
  const isSeller = currentUser?.role === 'seller';
  const isOwner = currentUser?.id === auction?.sellerId;
  const minBid = auction ? (auction.nextBid || (Number(auction.currentPrice) + Number(auction.minIncrement || 5000))) : 0;

  const handleSellerAction = (type) => {
      setModalConfig({
          isOpen: true,
          type: type, // 'cancel' or 'stop'
          title: type === 'cancel' ? "Batalkan Lelang" : "Hentikan Lelang",
          message: type === 'cancel' 
            ? "Apakah Anda yakin ingin membatalkan lelang ini? Tindakan ini tidak dapat dibatalkan." 
            : "Apakah Anda yakin ingin menghentikan lelang sekarang? Penawar tertinggi saat ini akan dinyatakan sebagai pemenang.",
          confirmText: type === 'cancel' ? "Ya, Batalkan" : "Ya, Hentikan",
          variant: "danger"
      });
  };

  const confirmSellerAction = async () => {
      try {
          if (modalConfig.type === 'cancel') {
              console.log("Cancelling auction...");
              
              // Call cancel auction API
              const response = await apiNode.post(`/auctions/${id}/cancel`, {
                  seller_id: currentUser?.id
              });
              
              if (response.data.success) {
                  console.log('✅ Auction cancelled successfully');
                  showSuccess('Lelang berhasil dibatalkan');
                  // Update auction status locally
                  setAuction(prev => ({
                      ...prev,
                      status: 'cancelled'
                  }));
                  
                  // Refresh data to get latest state
                  fetchAuctionData(false);
              }
          } else {
              console.log("Stopping auction...");
              
              // Call stop auction API
              const response = await apiNode.post(`/auctions/${id}/stop`, {
                  seller_id: currentUser?.id
              });
              
              if (response.data.success) {
                  console.log('✅ Auction stopped successfully');
                  showSuccess('Lelang berhasil dihentikan');
                  // Update auction status locally
                  setAuction(prev => ({
                      ...prev,
                      status: 'ended',
                      winnerId: response.data.data.winnerId
                  }));
                  
                  // Refresh data to get latest state
                  fetchAuctionData(false);
              }
          }
      } catch (error) {
          console.error('❌ Error in seller action:', error);
          const errorMsg = error.response?.data?.message || 'Gagal melakukan aksi. Silakan coba lagi.';
          showError(errorMsg);
      } finally {
          setModalConfig({ ...modalConfig, isOpen: false });
      }
  };

  const handlePlaceBid = useCallback(() => {
    if (!auction || !bidAmount || !socket || isBidding) return;
    
    // Validasi User Login
    if (!currentUser || !currentUser.id) {
        setBidError("Harap login terlebih dahulu untuk melakukan bid");
        showError("Harap login terlebih dahulu");
        return;
    }

    const amount = Number(bidAmount);
    
    // Validasi Client Side
    if (amount < minBid) {
        const errorMsg = `Minimal bid ${formatCurrency(minBid)}`;
        setBidError(errorMsg);
        showError(errorMsg);
        return;
    }
    if (amount > (currentUser?.balance || 0)) {
        setBidError("Saldo tidak cukup");
        showError("Saldo tidak cukup untuk melakukan bid");
        return;
    }

    console.log('📤 Sending bid:', { auctionId: id, bidAmount: amount, userId: currentUser.id });

    setIsBidding(true);
    // EMIT SOCKET EVENT (Kirim ke Node.js)
    socket.emit('place_bid', {
        auctionId: Number(id),
        bidAmount: amount
    });

    setBidError("");

  }, [auction, bidAmount, currentUser, id, minBid, socket, isBidding, showError]);

  // --- RENDER UI ---

  if (isLoading) return <div className="min-h-screen flex items-center justify-center text-[#03AC0E] font-bold">Memuat...</div>;
  if (!auction) return <div className="min-h-screen flex items-center justify-center text-gray-500">Lelang tidak ditemukan</div>;

  return (
    <div className="min-h-screen bg-[#F0F3F7] pb-12">
      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/auction" className="flex items-center gap-2 text-gray-500 hover:text-[#03AC0E] transition-colors font-semibold">
             <ArrowLeftIcon /> <span>Kembali</span>
          </Link>
          <div className="flex items-center gap-3">
             <div className="text-xs text-right hidden sm:block">
                <div className="text-gray-500">Saldo Anda</div>
                <div className="font-bold text-gray-800">{formatCurrency(currentUser?.balance || 0)}</div>
             </div>
             <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-gray-400">
                <WalletIcon />
             </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
         {/* Kiri: Gambar & Info Produk (8 cols) */}
         <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Image */}
                    <div className="aspect-square bg-gray-50 rounded-lg overflow-hidden border border-gray-100 relative group">
                        {auction.productImage ? (
                          <img src={`http://localhost:8080${auction.productImage}`} alt={auction.productName} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"/>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300">
                             <span className="text-6xl">📦</span>
                          </div>
                        )}
                        <div className="absolute top-2 right-2">
                            <StatusBadge status={auction.status} />
                        </div>
                    </div>

                    {/* Info */}
                    <div className="flex flex-col">
                        <h1 className="text-xl md:text-2xl font-bold text-gray-800 mb-2 leading-snug">{auction.productName || "Nama Produk"}</h1>
                        
                        <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-100">
                            <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center text-[#03AC0E]">
                                <StoreIcon />
                            </div>
                            <div>
                                <Link to={`/store/${auction.storeId || '#'}`} className="text-sm font-bold text-gray-700 hover:text-[#03AC0E] transition-colors">
                                    {auction.storeName || "Official Store"}
                                </Link>
                                <div className="text-xs text-[#03AC0E] font-semibold flex items-center gap-1">
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-y-3 gap-x-2 mb-4 p-3 bg-gray-50 rounded-lg border border-gray-100">
                            <div>
                                <div className="text-xs text-gray-500 mb-1">Harga Awal</div>
                                <div className="font-bold text-gray-700 text-sm">{formatCurrency(auction.startingPrice)}</div>
                            </div>
                            <div>
                                <div className="text-xs text-gray-500 mb-1">Kelipatan Bid</div>
                                <div className="font-bold text-gray-700 text-sm">{formatCurrency(auction.minIncrement)}</div>
                            </div>
                            <div className="col-span-2 pt-2 border-t border-gray-200">
                                <div className="text-xs text-gray-500 mb-1">Kuantitas</div>
                                <div className="font-bold text-gray-700 text-sm">{auction.quantity} Unit</div>
                            </div>
                            <div className="col-span-2 pt-2 border-t border-gray-200">
                                <div className="text-xs text-gray-500 mb-1">Waktu Mulai</div>
                                <div className="font-bold text-gray-700 text-sm">{formatDate(auction.startTime)}</div>
                            </div>
                            <div className="col-span-2 pt-2 border-t border-gray-200">
                                <div className="text-xs text-gray-500 mb-1">Waktu Berakhir</div>
                                <div className="font-bold text-gray-700 text-sm">{formatDate(auction.endTime)}</div>
                            </div>
                        </div>

                        <div className="mb-4">
                            <h3 className="text-sm font-bold text-gray-700 mb-2">Deskripsi Produk</h3>
                            <div className="text-sm text-gray-600 leading-relaxed line-clamp-6 hover:line-clamp-none transition-all">
                                {auction.description || "Tidak ada deskripsi produk."}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabel History */}
            <BidHistoryTable bids={bids} currentUser={currentUser} />
         </div>

         {/* Kanan: Panel Lelang (4 cols) */}
         <div className="lg:col-span-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5 sticky top-24">
                <h3 className="font-bold text-gray-800 text-lg mb-4">Ikuti Lelang</h3>
                
                {/* Connection Status */}
                {isConnected && (
                  <div className="mb-4 flex items-center gap-2 text-xs font-medium text-green-600 bg-green-50 px-3 py-2 rounded-md border border-green-100">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    Live Update Aktif
                  </div>
                )}
                
                {/* Countdown */}
                {auction.status === 'active' && auction.endTime && (
                    <div className="mb-6 bg-red-50 rounded-lg p-3 border border-red-100">
                         <div className="text-xs text-red-500 font-bold text-center mb-1 uppercase tracking-wider">Sisa Waktu</div>
                         <CountdownTimer 
                            endTime={auction.endTime}
                            startTime={null}
                            status="active"
                            onTimerEnd={() => {
                              console.log('Timer ended, refreshing auction data...');
                              fetchAuctionData(true);
                            }}
                         />
                    </div>
                )}

                {/* Harga Saat Ini */}
                <div className="mb-6">
                    <div className="text-sm text-gray-500 mb-1">Penawaran Tertinggi</div>
                    <div className="font-bold text-3xl text-[#FA591D]">{formatCurrency(auction.currentPrice)}</div>
                </div>
                
                {/* Form Bid (Hanya untuk Buyer & Active) */}
                {!isSeller && auction.status === 'active' && (
                    <div className="space-y-3">
                        <div className="relative">
                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <span className="text-gray-500 font-bold">Rp</span>
                             </div>
                             <input 
                                type="number" 
                                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#03AC0E] focus:border-transparent outline-none font-bold text-gray-700 transition-all"
                                value={bidAmount}
                                onChange={e => setBidAmount(e.target.value)}
                                placeholder="0"
                             />
                        </div>
                        <div className="flex justify-between text-xs text-gray-500 px-1">
                            <span>Min. kenaikan: {formatCurrency(auction.minIncrement || 5000)}</span>
                            <span>Min. bid: {formatCurrency(minBid)}</span>
                        </div>

                        {bidError && (
                            <div className="flex items-center gap-2 text-red-500 text-xs bg-red-50 p-2 rounded border border-red-100">
                                <AlertIcon /> {bidError}
                            </div>
                        )}
                        
                        <button 
                            onClick={handlePlaceBid}
                            disabled={isBidding || Number(bidAmount) < minBid || Number(bidAmount) > (currentUser?.balance || 0)}
                            className={`w-full py-3 font-bold rounded-lg transition-colors shadow-md flex items-center justify-center gap-2 ${
                                isBidding || Number(bidAmount) < minBid || Number(bidAmount) > (currentUser?.balance || 0)
                                ? "bg-gray-300 text-gray-500 cursor-not-allowed shadow-none"
                                : "bg-[#03AC0E] text-white hover:bg-[#02920C] active:bg-[#01790A] shadow-green-100"
                            }`}
                        >
                            {isBidding ? (
                                <>
                                    <div className="inline-block animate-spin rounded-full h-5 w-5 border-2 border-gray-400 border-t-white"></div>
                                    <span>Memproses...</span>
                                </>
                            ) : (
                                <>
                                    <GavelIcon /> Pasang Penawaran
                                </>
                            )}
                        </button>
                    </div>
                )}

                {/* Info Status untuk Seller */}
                {isSeller && (
                    <div className="mt-4 space-y-3">
                        <div className={`p-4 rounded-lg text-sm border flex items-start gap-3 ${
                            isOwner 
                                ? 'bg-blue-50 text-blue-700 border-blue-100' 
                                : 'bg-gray-50 text-gray-600 border-gray-200'
                        }`}>
                            <div className="mt-0.5"><UsersIcon /></div>
                            <div>
                                <div className="font-bold">
                                    {isOwner ? 'Mode Penjual' : 'Produk Seller Lain'}
                                </div>
                                <div>
                                    {isOwner 
                                        ? 'Anda sedang melihat halaman lelang produk Anda sendiri.'
                                        : 'Produk ini bukan milik toko Anda.'}
                                </div>
                            </div>
                        </div>
                        
                        {auction.status === 'active' && isOwner && (
                            <div className="grid grid-cols-1 gap-2">
                                {bids.length === 0 ? (
                                    <button 
                                        onClick={() => handleSellerAction('cancel')}
                                        className="w-full py-2 border border-red-500 text-red-500 font-bold rounded-lg hover:bg-red-50 transition-colors"
                                    >
                                        Batalkan Lelang
                                    </button>
                                ) : (
                                    <button 
                                        onClick={() => handleSellerAction('stop')}
                                        className="w-full py-2 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 transition-colors"
                                    >
                                        Hentikan Lelang
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                )}

                 {/* Status Ended */}
                 {auction.status === 'ended' && (
                    <div className="mt-4 p-6 bg-gray-100 text-center rounded-lg border border-gray-200">
                        <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-500">
                            <TrophyIcon />
                        </div>
                        <div className="font-bold text-gray-700 mb-1">Lelang Telah Berakhir</div>
                        <div className="text-sm text-gray-500">
                          {auction.winnerId ? (
                            <span>Pemenang: <span className="font-bold text-gray-800">{bids.find(b => b.bidder_id === auction.winnerId)?.bidder_name || "User #" + auction.winnerId}</span></span>
                          ) : (
                            "Tidak ada penawar"
                          )}
                        </div>
                    </div>
                )}
                
                {/* Status Scheduled */}
                {auction.status === 'scheduled' && auction.startTime && (
                    <div className="mt-4 p-6 bg-yellow-50 text-center rounded-lg border border-yellow-100">
                        <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3 text-yellow-600">
                            <ClockIcon />
                        </div>
                        <div className="font-bold text-yellow-800 mb-1">Segera Dimulai</div>
                        <div className="text-sm text-yellow-700 mb-3">
                          Mulai pada: <span className="font-bold">{formatDate(auction.startTime)}</span>
                        </div>
                        <div className="bg-white/50 rounded-lg p-2 border border-yellow-200">
                             <CountdownTimer 
                                endTime={null}
                                startTime={auction.startTime}
                                status="scheduled"
                             />
                        </div>
                    </div>
                )}
            </div>
         </div>
      </div>

      <ConfirmationModal 
        isOpen={modalConfig.isOpen}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        onConfirm={confirmSellerAction}
        title={modalConfig.title}
        message={modalConfig.message}
        confirmText={modalConfig.confirmText}
        confirmVariant={modalConfig.variant}
      />
    </div>
  );
}