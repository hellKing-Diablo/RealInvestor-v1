import { useState, useMemo } from 'react'
import Layout from '../components/dashboard/Layout'
import PortfolioSummary from '../components/dashboard/PortfolioSummary'
import WatchlistWidget from '../components/dashboard/WatchlistWidget'
import PortfolioChart from '../components/charts/PortfolioChart'
import AllocationChart from '../components/charts/AllocationChart'
import { usePortfolio } from '../hooks/usePortfolio'
import { useMultipleQuotes } from '../hooks/useMarketData'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const [chartTimeframe, setChartTimeframe] = useState('1M')
  const { user } = useAuth()
  const { data: portfolio, isLoading: portfolioLoading } = usePortfolio()

  const symbols = useMemo(() => {
    return portfolio?.holdings?.map((h) => h.symbol) || []
  }, [portfolio])

  const { data: quotes } = useMultipleQuotes(symbols)

  const timeframes = ['1D', '1W', '1M', '3M', '6M', '1Y', 'ALL']

  const mockChartData = useMemo(() => {
    const data = []
    const now = new Date()
    let value = 10000

    for (let i = 30; i >= 0; i--) {
      const date = new Date(now)
      date.setDate(date.getDate() - i)
      value = value * (1 + (Math.random() - 0.48) * 0.03)
      data.push({
        date: date.toISOString(),
        value: value,
      })
    }
    return data
  }, [])

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.displayName?.split(' ')[0] || 'Investor'}
          </h1>
          <p className="text-gray-600">Here's an overview of your portfolio</p>
        </div>

        <PortfolioSummary holdings={portfolio?.holdings} quotes={quotes} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Portfolio Performance</h3>
              <div className="flex gap-1">
                {timeframes.map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setChartTimeframe(tf)}
                    className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                      chartTimeframe === tf
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
            <PortfolioChart data={mockChartData} timeframe={chartTimeframe} />
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Asset Allocation</h3>
            <AllocationChart holdings={portfolio?.holdings} quotes={quotes} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Holdings</h3>
            {portfolioLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse flex justify-between">
                    <div className="h-4 bg-gray-200 rounded w-24"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                  </div>
                ))}
              </div>
            ) : portfolio?.holdings?.length ? (
              <div className="space-y-3">
                {portfolio.holdings.slice(0, 5).map((holding) => {
                  const quote = quotes?.[holding.symbol]
                  const value = quote ? holding.quantity * quote.price : 0
                  const gain = quote
                    ? (quote.price - holding.avgPrice) * holding.quantity
                    : 0
                  const gainPercent = holding.avgPrice
                    ? ((quote?.price - holding.avgPrice) / holding.avgPrice) * 100
                    : 0

                  return (
                    <div
                      key={holding.id}
                      className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{holding.symbol}</p>
                        <p className="text-sm text-gray-500">
                          {holding.quantity.toFixed(2)} shares
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-gray-900">
                          ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </p>
                        <p
                          className={`text-sm ${
                            gain >= 0 ? 'text-success' : 'text-danger'
                          }`}
                        >
                          {gain >= 0 ? '+' : ''}
                          {gainPercent.toFixed(2)}%
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">
                No holdings yet. Add stocks to your portfolio.
              </p>
            )}
          </div>

          <WatchlistWidget />
        </div>
      </div>
    </Layout>
  )
}
