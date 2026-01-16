import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import Layout from '../components/dashboard/Layout'
import StockChart from '../components/charts/StockChart'
import { marketService } from '../services/api'

const REFRESH_INTERVAL = 10000 // 10 seconds

export default function Market() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStock, setSelectedStock] = useState('AAPL')
  const [lastUpdated, setLastUpdated] = useState(new Date())

  const popularStocks = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'NVDA', 'META', 'JPM']

  // Live ticker - refreshes every 10 seconds
  const { data: tickerData, isLoading: tickerLoading } = useQuery({
    queryKey: ['ticker', popularStocks],
    queryFn: async () => {
      const res = await marketService.getMultipleQuotes(popularStocks)
      setLastUpdated(new Date())
      return res.data
    },
    refetchInterval: REFRESH_INTERVAL,
    staleTime: 5000,
  })

  // Selected stock quote - refreshes every 10 seconds
  const { data: quote, isLoading: quoteLoading } = useQuery({
    queryKey: ['quote', selectedStock],
    queryFn: () => marketService.getQuote(selectedStock).then(res => res.data),
    refetchInterval: REFRESH_INTERVAL,
    enabled: !!selectedStock,
  })

  // Historical data for chart
  const { data: history, isLoading: historyLoading } = useQuery({
    queryKey: ['history', selectedStock],
    queryFn: () => marketService.getHistory(selectedStock).then(res => res.data),
    enabled: !!selectedStock,
    staleTime: 60000,
  })

  // Search results
  const { data: searchResults } = useQuery({
    queryKey: ['search', searchQuery],
    queryFn: () => marketService.searchStocks(searchQuery).then(res => res.data),
    enabled: searchQuery.length >= 2,
  })

  const formatCurrency = (value) => {
    if (!value) return '$0.00'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value)
  }

  const formatChange = (change, percent) => {
    if (change === undefined) return ''
    const sign = change >= 0 ? '+' : ''
    return `${sign}${change.toFixed(2)} (${sign}${percent?.toFixed(2)}%)`
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header with live indicator */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Market</h1>
            <p className="text-gray-600">Live stock prices and market data</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
            <span>Live</span>
            <span className="text-gray-400">|</span>
            <span>Updated: {lastUpdated.toLocaleTimeString()}</span>
          </div>
        </div>

        {/* Live Ticker */}
        <div className="card bg-gray-900 text-white overflow-hidden">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs uppercase tracking-wider text-gray-400">Live Ticker</span>
            <span className="text-xs text-gray-500">• Auto-refreshes every 10s</span>
          </div>
          {tickerLoading ? (
            <div className="flex gap-6 overflow-x-auto pb-2">
              {popularStocks.map((s) => (
                <div key={s} className="animate-pulse flex-shrink-0">
                  <div className="h-4 bg-gray-700 rounded w-12 mb-1"></div>
                  <div className="h-6 bg-gray-700 rounded w-20"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex gap-6 overflow-x-auto pb-2">
              {popularStocks.map((symbol) => {
                const stock = tickerData?.[symbol]
                const isUp = stock?.change >= 0
                return (
                  <button
                    key={symbol}
                    onClick={() => setSelectedStock(symbol)}
                    className={`flex-shrink-0 text-left p-2 rounded-lg transition-colors ${
                      selectedStock === symbol ? 'bg-gray-700' : 'hover:bg-gray-800'
                    }`}
                  >
                    <div className="text-xs text-gray-400">{symbol}</div>
                    <div className="text-lg font-bold">
                      {stock ? formatCurrency(stock.price) : '...'}
                    </div>
                    <div className={`text-sm ${isUp ? 'text-green-400' : 'text-red-400'}`}>
                      {stock ? formatChange(stock.change, stock.changePercent) : ''}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <input
            type="text"
            className="input pl-10"
            placeholder="Search stocks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          {searchResults?.length > 0 && searchQuery && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-64 overflow-auto">
              {searchResults.map((result) => (
                <button
                  key={result.symbol}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 flex justify-between items-center border-b border-gray-100 last:border-0"
                  onClick={() => {
                    setSelectedStock(result.symbol)
                    setSearchQuery('')
                  }}
                >
                  <div>
                    <span className="font-medium text-gray-900">{result.symbol}</span>
                    <p className="text-sm text-gray-500">{result.name}</p>
                  </div>
                  <span className="text-sm text-gray-400">{result.type}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Stock Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-gray-900">{selectedStock}</h2>
                  {quote?.name && (
                    <span className="text-gray-500">{quote.name}</span>
                  )}
                </div>
                {!quoteLoading && quote && (
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-3xl font-bold">
                      {formatCurrency(quote.price)}
                    </span>
                    <span
                      className={`text-lg font-medium ${
                        quote.change >= 0 ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {formatChange(quote.change, quote.changePercent)}
                    </span>
                  </div>
                )}
              </div>
              <div className="text-right text-sm text-gray-500">
                <div>Auto-refreshing</div>
                <div className="flex items-center gap-1 justify-end">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  Live
                </div>
              </div>
            </div>

            {historyLoading ? (
              <div className="h-[300px] flex items-center justify-center">
                <div className="animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full" />
              </div>
            ) : (
              <StockChart data={history} symbol={selectedStock} />
            )}
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Details</h3>
            {quoteLoading ? (
              <div className="space-y-3">
                {[...Array(7)].map((_, i) => (
                  <div key={i} className="animate-pulse flex justify-between">
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                    <div className="h-4 bg-gray-200 rounded w-24"></div>
                  </div>
                ))}
              </div>
            ) : quote ? (
              <div className="space-y-3">
                {[
                  { label: 'Open', value: formatCurrency(quote.open) },
                  { label: 'High', value: formatCurrency(quote.high) },
                  { label: 'Low', value: formatCurrency(quote.low) },
                  { label: 'Previous Close', value: formatCurrency(quote.previousClose) },
                  { label: 'Volume', value: quote.volume?.toLocaleString() },
                  { label: '52 Week High', value: formatCurrency(quote.week52High) },
                  { label: '52 Week Low', value: formatCurrency(quote.week52Low) },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex justify-between py-2 border-b border-gray-100 last:border-0"
                  >
                    <span className="text-gray-500">{item.label}</span>
                    <span className="font-medium text-gray-900">{item.value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No data available</p>
            )}

            {/* Market Status */}
            <div className="mt-6 pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Market Status</span>
                <span className="flex items-center gap-1 text-green-600 font-medium">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Data Live
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
