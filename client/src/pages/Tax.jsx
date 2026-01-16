import { useState, useMemo } from 'react'
import Layout from '../components/dashboard/Layout'
import { usePortfolio } from '../hooks/usePortfolio'
import { useMultipleQuotes } from '../hooks/useMarketData'

export default function Tax() {
  const [selectedYear] = useState(new Date().getFullYear())
  const { data: portfolio } = usePortfolio()

  const symbols = useMemo(() => {
    return portfolio?.holdings?.map((h) => h.symbol) || []
  }, [portfolio])

  const { data: quotes } = useMultipleQuotes(symbols)

  const taxSummary = useMemo(() => {
    if (!portfolio?.holdings || !quotes) {
      return {
        shortTermGains: 0,
        longTermGains: 0,
        unrealizedGains: 0,
        unrealizedLosses: 0,
        harvestingOpportunities: [],
      }
    }

    let shortTermGains = 0
    let longTermGains = 0
    let unrealizedGains = 0
    let unrealizedLosses = 0
    const harvestingOpportunities = []

    const oneYearAgo = new Date()
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)

    portfolio.holdings.forEach((holding) => {
      const quote = quotes[holding.symbol]
      if (!quote) return

      const gain = (quote.price - holding.avgPrice) * holding.quantity
      const purchaseDate = new Date(holding.purchaseDate)
      const isLongTerm = purchaseDate < oneYearAgo

      if (gain >= 0) {
        unrealizedGains += gain
      } else {
        unrealizedLosses += Math.abs(gain)
        harvestingOpportunities.push({
          symbol: holding.symbol,
          loss: Math.abs(gain),
          isLongTerm,
        })
      }
    })

    return {
      shortTermGains,
      longTermGains,
      unrealizedGains,
      unrealizedLosses,
      harvestingOpportunities: harvestingOpportunities.sort((a, b) => b.loss - a.loss),
    }
  }, [portfolio, quotes])

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value)
  }

  const taxRates = {
    shortTerm: { rate: '10-37%', label: 'Ordinary income rates' },
    longTerm: { rate: '0-20%', label: 'Preferential rates' },
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tax Center</h1>
          <p className="text-gray-600">
            Track capital gains and optimize your tax strategy
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">Unrealized Gains</p>
            <p className="text-2xl font-bold text-success">
              {formatCurrency(taxSummary.unrealizedGains)}
            </p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">Unrealized Losses</p>
            <p className="text-2xl font-bold text-danger">
              {formatCurrency(taxSummary.unrealizedLosses)}
            </p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">Net Position</p>
            <p
              className={`text-2xl font-bold ${
                taxSummary.unrealizedGains - taxSummary.unrealizedLosses >= 0
                  ? 'text-success'
                  : 'text-danger'
              }`}
            >
              {formatCurrency(taxSummary.unrealizedGains - taxSummary.unrealizedLosses)}
            </p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-500 mb-1">Harvesting Opportunities</p>
            <p className="text-2xl font-bold text-primary-600">
              {taxSummary.harvestingOpportunities.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Capital Gains Tax Rates ({selectedYear})
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-gray-900">Short-Term Gains</span>
                  <span className="text-primary-600 font-bold">{taxRates.shortTerm.rate}</span>
                </div>
                <p className="text-sm text-gray-500">{taxRates.shortTerm.label}</p>
                <p className="text-xs text-gray-400 mt-1">
                  Assets held less than 1 year
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-gray-900">Long-Term Gains</span>
                  <span className="text-success font-bold">{taxRates.longTerm.rate}</span>
                </div>
                <p className="text-sm text-gray-500">{taxRates.longTerm.label}</p>
                <p className="text-xs text-gray-400 mt-1">
                  Assets held more than 1 year
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Tax-Loss Harvesting Opportunities
            </h3>
            {taxSummary.harvestingOpportunities.length > 0 ? (
              <div className="space-y-3">
                {taxSummary.harvestingOpportunities.slice(0, 5).map((opp) => (
                  <div
                    key={opp.symbol}
                    className="flex items-center justify-between p-3 bg-red-50 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{opp.symbol}</p>
                      <p className="text-sm text-gray-500">
                        {opp.isLongTerm ? 'Long-term' : 'Short-term'} loss
                      </p>
                    </div>
                    <p className="font-bold text-danger">-{formatCurrency(opp.loss)}</p>
                  </div>
                ))}
                <p className="text-sm text-gray-500 mt-2">
                  Consider selling these positions to realize losses and offset gains.
                </p>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No tax-loss harvesting opportunities at this time.</p>
                <p className="text-sm mt-1">
                  All your positions are currently profitable.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Tax Tips</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Hold for Long-Term</h4>
              <p className="text-sm text-gray-600">
                Holding investments for over a year qualifies you for lower long-term
                capital gains rates.
              </p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Tax-Loss Harvesting</h4>
              <p className="text-sm text-gray-600">
                Sell losing positions to offset gains. Be aware of wash sale rules
                (30-day period).
              </p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Tax-Advantaged Accounts</h4>
              <p className="text-sm text-gray-600">
                Consider using IRAs or 401(k)s for tax-deferred or tax-free growth.
              </p>
            </div>
          </div>
        </div>

        <div className="card bg-yellow-50 border-yellow-200">
          <div className="flex gap-3">
            <svg className="w-6 h-6 text-yellow-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <h4 className="font-medium text-yellow-800">Disclaimer</h4>
              <p className="text-sm text-yellow-700 mt-1">
                This information is for educational purposes only and should not be
                considered tax advice. Please consult a qualified tax professional for
                personalized guidance.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
