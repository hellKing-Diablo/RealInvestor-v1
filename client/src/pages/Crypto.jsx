import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Layout from '../components/dashboard/Layout'
import { cryptoService } from '../services/api'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

const REFRESH_INTERVAL = 15000 // 15 seconds

export default function Crypto() {
  const [selectedCrypto, setSelectedCrypto] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [lastUpdated, setLastUpdated] = useState(new Date())

  // Top cryptos - auto refresh
  const { data: cryptos, isLoading: cryptosLoading } = useQuery({
    queryKey: ['top-cryptos'],
    queryFn: async () => {
      const res = await cryptoService.getTopCryptos(20)
      setLastUpdated(new Date())
      return res.data
    },
    refetchInterval: REFRESH_INTERVAL,
  })

  // Global stats
  const { data: globalStats } = useQuery({
    queryKey: ['global-stats'],
    queryFn: () => cryptoService.getGlobalStats().then(res => res.data),
    refetchInterval: REFRESH_INTERVAL,
  })

  // Selected crypto details
  const { data: cryptoDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['crypto-detail', selectedCrypto?.id],
    queryFn: () => cryptoService.getCryptoPrice(selectedCrypto.id).then(res => res.data),
    enabled: !!selectedCrypto?.id,
    refetchInterval: REFRESH_INTERVAL,
  })

  // Crypto history for chart
  const { data: cryptoHistory } = useQuery({
    queryKey: ['crypto-history', selectedCrypto?.id],
    queryFn: () => cryptoService.getCryptoHistory(selectedCrypto.id, 30).then(res => res.data),
    enabled: !!selectedCrypto?.id,
  })

  // Search
  const { data: searchResults } = useQuery({
    queryKey: ['crypto-search', searchQuery],
    queryFn: () => cryptoService.searchCrypto(searchQuery).then(res => res.data),
    enabled: searchQuery.length >= 2,
  })

  const formatCurrency = (value, decimals = 2) => {
    if (!value) return '$0.00'
    if (value < 1) {
      return '$' + value.toFixed(6)
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value)
  }

  const formatLargeNumber = (value) => {
    if (!value) return '0'
    if (value >= 1e12) return '$' + (value / 1e12).toFixed(2) + 'T'
    if (value >= 1e9) return '$' + (value / 1e9).toFixed(2) + 'B'
    if (value >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M'
    return '$' + value.toLocaleString()
  }

  const formatPercent = (value) => {
    if (value === undefined || value === null) return '0.00%'
    const sign = value >= 0 ? '+' : ''
    return sign + value.toFixed(2) + '%'
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Crypto Market</h1>
            <p className="text-gray-600">Live cryptocurrency prices</p>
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

        {/* Global Stats */}
        {globalStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card">
              <p className="text-sm text-gray-500">Total Market Cap</p>
              <p className="text-xl font-bold">{formatLargeNumber(globalStats.totalMarketCap)}</p>
              <p className={`text-sm ${globalStats.marketCapChange24h >= 0 ? 'text-success' : 'text-danger'}`}>
                {formatPercent(globalStats.marketCapChange24h)} (24h)
              </p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-500">24h Volume</p>
              <p className="text-xl font-bold">{formatLargeNumber(globalStats.totalVolume24h)}</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-500">BTC Dominance</p>
              <p className="text-xl font-bold">{globalStats.btcDominance?.toFixed(1)}%</p>
            </div>
            <div className="card">
              <p className="text-sm text-gray-500">Active Cryptos</p>
              <p className="text-xl font-bold">{globalStats.activeCryptos?.toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative max-w-md">
          <input
            type="text"
            className="input pl-10"
            placeholder="Search cryptocurrencies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          {searchResults?.length > 0 && searchQuery && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-64 overflow-auto">
              {searchResults.map((result) => (
                <button
                  key={result.id}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3"
                  onClick={() => {
                    setSelectedCrypto(result)
                    setSearchQuery('')
                  }}
                >
                  {result.image && <img src={result.image} alt={result.symbol} className="w-6 h-6" />}
                  <div>
                    <span className="font-medium">{result.symbol}</span>
                    <span className="text-sm text-gray-500 ml-2">{result.name}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Crypto Table */}
          <div className="lg:col-span-2 card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Cryptocurrencies</h3>
            {cryptosLoading ? (
              <div className="space-y-3">
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="animate-pulse flex items-center gap-4">
                    <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                    <div className="h-4 bg-gray-200 rounded w-24 ml-auto"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 text-sm font-medium text-gray-500">#</th>
                      <th className="text-left py-2 text-sm font-medium text-gray-500">Name</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-500">Price</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-500">24h %</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-500">7d %</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-500 hidden md:table-cell">Market Cap</th>
                      <th className="text-right py-2 text-sm font-medium text-gray-500 hidden lg:table-cell">7d Chart</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cryptos?.map((crypto) => (
                      <tr
                        key={crypto.id}
                        className={`border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                          selectedCrypto?.id === crypto.id ? 'bg-primary-50' : ''
                        }`}
                        onClick={() => setSelectedCrypto(crypto)}
                      >
                        <td className="py-3 text-sm text-gray-500">{crypto.marketCapRank}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            {crypto.image && (
                              <img src={crypto.image} alt={crypto.symbol} className="w-6 h-6" />
                            )}
                            <div>
                              <p className="font-medium text-gray-900">{crypto.name}</p>
                              <p className="text-xs text-gray-500">{crypto.symbol}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 text-right font-medium">{formatCurrency(crypto.price)}</td>
                        <td className={`py-3 text-right ${crypto.change24h >= 0 ? 'text-success' : 'text-danger'}`}>
                          {formatPercent(crypto.change24h)}
                        </td>
                        <td className={`py-3 text-right ${crypto.change7d >= 0 ? 'text-success' : 'text-danger'}`}>
                          {formatPercent(crypto.change7d)}
                        </td>
                        <td className="py-3 text-right text-sm text-gray-500 hidden md:table-cell">
                          {formatLargeNumber(crypto.marketCap)}
                        </td>
                        <td className="py-3 text-right hidden lg:table-cell">
                          {crypto.sparkline?.length > 0 && (
                            <div className="w-24 h-8 ml-auto">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={crypto.sparkline.map((p, i) => ({ p }))}>
                                  <Area
                                    type="monotone"
                                    dataKey="p"
                                    stroke={crypto.change7d >= 0 ? '#10b981' : '#ef4444'}
                                    fill={crypto.change7d >= 0 ? '#10b98120' : '#ef444420'}
                                    strokeWidth={1}
                                  />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Selected Crypto Details */}
          <div className="card">
            {selectedCrypto ? (
              <>
                <div className="flex items-center gap-3 mb-4">
                  {(cryptoDetail?.image || selectedCrypto.image) && (
                    <img
                      src={cryptoDetail?.image || selectedCrypto.image}
                      alt={selectedCrypto.symbol}
                      className="w-10 h-10"
                    />
                  )}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{selectedCrypto.name}</h3>
                    <p className="text-sm text-gray-500">{selectedCrypto.symbol}</p>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-3xl font-bold">
                    {formatCurrency(cryptoDetail?.price || selectedCrypto.price)}
                  </p>
                  <p className={`text-lg ${(cryptoDetail?.change24h || selectedCrypto.change24h) >= 0 ? 'text-success' : 'text-danger'}`}>
                    {formatPercent(cryptoDetail?.change24h || selectedCrypto.change24h)} (24h)
                  </p>
                </div>

                {/* Mini Chart */}
                {cryptoHistory && (
                  <div className="h-32 mb-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={cryptoHistory}>
                        <XAxis dataKey="date" hide />
                        <YAxis hide domain={['dataMin', 'dataMax']} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload?.length) {
                              return (
                                <div className="bg-white p-2 rounded shadow border text-sm">
                                  <p>{payload[0].payload.date}</p>
                                  <p className="font-bold">{formatCurrency(payload[0].value)}</p>
                                </div>
                              )
                            }
                            return null
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="price"
                          stroke="#3b82f6"
                          fill="#3b82f620"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Stats */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Market Cap</span>
                    <span className="font-medium">{formatLargeNumber(cryptoDetail?.marketCap || selectedCrypto.marketCap)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">24h Volume</span>
                    <span className="font-medium">{formatLargeNumber(cryptoDetail?.volume24h || selectedCrypto.volume24h)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">24h High</span>
                    <span className="font-medium">{formatCurrency(cryptoDetail?.high24h || selectedCrypto.high24h)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">24h Low</span>
                    <span className="font-medium">{formatCurrency(cryptoDetail?.low24h || selectedCrypto.low24h)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">All Time High</span>
                    <span className="font-medium">{formatCurrency(cryptoDetail?.ath || selectedCrypto.ath)}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-500">Circulating Supply</span>
                    <span className="font-medium">
                      {(cryptoDetail?.circulatingSupply || selectedCrypto.circulatingSupply)?.toLocaleString()} {selectedCrypto.symbol}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <p>Select a cryptocurrency to view details</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
