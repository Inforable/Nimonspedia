import React from 'react';

export default function StatusBadge({ status }) {
  const config = {
    active: { 
      label: "Sedang Berlangsung", 
      className: "bg-green-100 text-green-700 border border-green-200" 
    },
    scheduled: { 
      label: "Akan Datang", 
      className: "bg-yellow-100 text-yellow-700 border border-yellow-200" 
    },
    ended: { 
      label: "Berakhir", 
      className: "bg-gray-100 text-gray-600 border border-gray-200" 
    },
    cancelled: { 
      label: "Dibatalkan", 
      className: "bg-red-100 text-red-600 border border-red-200" 
    },
  };
  
  const { label, className } = config[status] || config.active;
  
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-md text-xs font-bold ${className}`}>
      {label}
    </span>
  );
}
