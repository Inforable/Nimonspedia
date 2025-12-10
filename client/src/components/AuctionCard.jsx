import React from 'react';
import { useNavigate } from 'react-router-dom';
import CountdownTimer from './CountdownTimer';

// SVG Icons
const PackageIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16.5 9.4 7.55 4.24"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.29 7 12 12 20.71 7"/><line x1="12" y1="22" x2="12" y2="12"/></svg>;
const StoreIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;
const UsersIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
const CheckIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;

const AuctionCard = ({ auction }) => {
  const navigate = useNavigate();

  const handleCardClick = () => {
    navigate(`/auction/${auction.auctionId}`);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <div
      onClick={handleCardClick}
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer overflow-hidden border border-gray-200 group"
    >
      {/* Product Image */}
      <div className="relative h-48 bg-gray-50 overflow-hidden">
        {auction.productImage ? (
          <img
            src={`http://localhost:8080${auction.productImage}`}
            alt={auction.productName}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              e.target.src = 'https://via.placeholder.com/400x300?text=No+Image';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-300">
            <PackageIcon />
          </div>
        )}
        
        {/* Status Badge */}
        <div className="absolute top-2 right-2">
          <span
            className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wide ${
              auction.status === 'active'
                ? 'bg-[#03AC0E] text-white'
                : 'bg-[#FA591D] text-white'
            }`}
          >
            {auction.status === 'active' ? 'Live' : 'Segera'}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-3">
        {/* Product Name */}
        <h3 className="text-sm font-semibold text-gray-800 mb-1 line-clamp-2 min-h-[40px] leading-snug group-hover:text-[#03AC0E] transition-colors">
          {auction.productName || 'Produk Lelang'}
        </h3>

        {/* Current Price or Starting Price */}
        <div className="mb-2">
          <p className="text-xs text-gray-500 mb-0.5">
            {auction.status === 'active' ? 'Penawaran Tertinggi' : 'Harga Awal'}
          </p>
          <p className="text-base font-bold text-[#FA591D]">
            {formatPrice(auction.currentPrice)}
          </p>
        </div>

        {/* Store Name */}
        <div className="flex items-center gap-1 mb-3 pb-3 border-b border-gray-100">
            <div className="text-gray-400"><StoreIcon /></div>
            <p className="text-xs text-gray-500 truncate flex-1">{auction.storeName || 'Official Store'}</p>
            <div className="text-[#03AC0E]"><CheckIcon /></div>
        </div>

        {/* Countdown Timer */}
        <div className="mb-2">
          <CountdownTimer
            endTime={auction.endTime}
            startTime={auction.startTime}
            status={auction.status}
          />
        </div>

        {/* Bidders Count */}
        <div className="flex items-center text-xs text-gray-500">
          <span className="mr-1.5"><UsersIcon /></span>
          <span>{auction.totalBids || 0} orang telah menawar</span>
        </div>
      </div>
    </div>
  );
};

export default AuctionCard;
