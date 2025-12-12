import React, { useState } from 'react';
import { formatCurrency, formatTime } from '../../utils/formatters';

export default function BidHistoryTable({ bids, currentUser }) {
  const [visibleCount, setVisibleCount] = useState(10);
  const visibleBids = bids.slice(0, visibleCount);
  
  // Calculate unique bidders
  const uniqueBidders = new Set(bids.map(bid => bid.bidder_id)).size;

  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide">
          Riwayat Penawaran
        </h3>
        <span className="text-xs font-semibold text-gray-500 bg-white px-2 py-1 rounded border">
          {uniqueBidders} penawar
        </span>
      </div>
      
      <div className="overflow-x-auto max-h-[400px] overflow-y-auto custom-scrollbar">
        <table className="w-full">
          <thead className="bg-white sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-bold text-gray-400 uppercase">
                Penawar
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-400 uppercase">
                Harga
              </th>
              <th className="px-4 py-3 text-right text-xs font-bold text-gray-400 uppercase">
                Waktu
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {bids.length === 0 ? (
              <tr>
                <td colSpan="3" className="px-4 py-8 text-center text-gray-400 text-sm">
                  Belum ada penawaran
                </td>
              </tr>
            ) : (
              visibleBids.map((bid, index) => {
                const isMyBid = currentUser && bid.bidder_id === currentUser.id;
                const bidderName = bid.bidder_name || "Anonymous";
                const firstChar = bidderName.charAt(0).toUpperCase();
                const bidAmount = bid.bid_amount || 0;
                const bidTime = bid.bid_time || new Date().toISOString();
                
                return (
                  <tr 
                    key={index} 
                    className={
                      index === 0 
                        ? "bg-green-50/50" 
                        : (isMyBid ? "bg-blue-50/50" : "hover:bg-gray-50")
                    }
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-700">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs text-white ${
                          index === 0 ? 'bg-[#03AC0E]' : 'bg-gray-300'
                        }`}>
                          {firstChar}
                        </div>
                        <span className={isMyBid ? "font-bold text-blue-600" : ""}>
                          {isMyBid ? "Anda" : bidderName}
                        </span>
                        {index === 0 && (
                          <span className="text-xs text-[#03AC0E] font-bold border border-green-200 px-1 rounded">
                            Tertinggi
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-[#FA591D]">
                      {formatCurrency(bidAmount)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-gray-400">
                      {formatTime(bidTime)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        
        {bids.length > visibleCount && (
          <div className="p-2 text-center border-t border-gray-100">
            <button 
              onClick={() => setVisibleCount(prev => prev + 10)}
              className="text-xs font-bold text-[#03AC0E] hover:underline"
            >
              Muat Lebih Banyak
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
