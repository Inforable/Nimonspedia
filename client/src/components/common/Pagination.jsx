import React from 'react';


export const Pagination = ({
  currentPage,
  totalPages,
  pageNumbers,
  canGoPrev,
  canGoNext,
  goToPage,
  prevPage,
  nextPage,
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-2 mt-6">
      {/* Previous Button */}
      <button
        onClick={prevPage}
        disabled={!canGoPrev}
        className={`px-3 py-2 rounded-md font-medium transition-colors ${
          canGoPrev
            ? 'bg-white text-green-700 border border-green-300 hover:bg-green-50'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
        aria-label="Previous page"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>

      {/* Page Numbers */}
      <div className="flex items-center gap-1">
        {pageNumbers.map((page, index) => (
          <React.Fragment key={index}>
            {page === '...' ? (
              <span className="px-3 py-2 text-gray-500">...</span>
            ) : (
              <button
                onClick={() => goToPage(page)}
                className={`px-4 py-2 rounded-md font-medium transition-colors ${
                  currentPage === page
                    ? 'bg-green-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
                aria-label={`Go to page ${page}`}
                aria-current={currentPage === page ? 'page' : undefined}
              >
                {page}
              </button>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Next Button */}
      <button
        onClick={nextPage}
        disabled={!canGoNext}
        className={`px-3 py-2 rounded-md font-medium transition-colors ${
          canGoNext
            ? 'bg-white text-green-700 border border-green-300 hover:bg-green-50'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
        aria-label="Next page"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>
    </div>
  );
};

export default Pagination;
