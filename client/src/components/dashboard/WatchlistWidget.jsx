import { useState } from 'react'
import { useStockSearch, useMultipleQuotes } from '../../hooks/useMarketData'

const defaultWatchlist = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA']

export default function WatchlistWidget() {
  const [watchlist, setWatchlist] = useState(defaultWatchlist)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  const { data: quotes, isLoading } = useMultipleQuotes(watchlist)
  const { data: searchResults } = useStockSearch(searchQuery)

  const addToWatchlist = (symbol) => {
    if (!watchlist.includes(symbol)) {
      setWatchlist([...watchlist, symbol])
    }
    setShowSearch(false)
    setSearchQuery('')
  }

  const removeFromWatchlist = (symbol) => {
    setWatchlist(watchlist.filter((s) => s !== symbol))
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price)
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Watchlist</h3>
        <button
          onClick={() => setShowSearch(!showSearch)}
          className="text-primary-600 hover:text-primary-700 text-sm font-medium"
        >
          + Add Stock
        </button>
      </div>

      {showSearch && (
        <div className="mb-4 relative">
          <input
            type="text"
            className="input"
            placeholder="Search stocks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />
          {searchResults?.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-48 overflow-auto">
              {searchResults.map((result) => (
                <button
                  key={result.symbol}
                  className="w-full px-4 py-2 text-left hover:bg-gray-50 flex justify-between items-center"
                  onClick={() => addToWatchlist(result.symbol)}
                >
                  <span className="font-medium">{result.symbol}</span>
                  <span className="text-sm text-gray-500 truncate ml-2">
                    {result.name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse flex justify-between">
              <div className="h-4 bg-gray-200 rounded w-16"></div>
              <div className="h-4 bg-gray-200 rounded w-20"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {watchlist.map((symbol) => {
            const quote = quotes?.[symbol]
            return (
              <div
                key={symbol}
                className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
              >
                <div>
                  <p className="font-medium text-gray-900">{symbol}</p>
                  {quote && (
                    <p className="text-sm text-gray-500">
                      {formatPrice(quote.price)}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {quote && (
                    <span
                      className={`text-sm font-medium ${
                        quote.change >= 0 ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {quote.change >= 0 ? '+' : ''}
                      {quote.changePercent?.toFixed(2)}%
                    </span>
                  )}
                  <button
                    onClick={() => removeFromWatchlist(symbol)}
                    className="text-gray-400 hover:text-danger"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
