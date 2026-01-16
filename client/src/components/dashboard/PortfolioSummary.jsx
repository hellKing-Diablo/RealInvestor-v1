import { useMemo } from 'react'

export default function PortfolioSummary({ holdings, quotes }) {
  const summary = useMemo(() => {
    if (!holdings?.length || !quotes) {
      return {
        totalValue: 0,
        totalCost: 0,
        totalGain: 0,
        percentGain: 0,
        dayChange: 0,
        dayChangePercent: 0,
      }
    }

    let totalValue = 0
    let totalCost = 0
    let dayChange = 0

    holdings.forEach((holding) => {
      const quote = quotes[holding.symbol]
      if (quote) {
        const currentValue = holding.quantity * quote.price
        const cost = holding.quantity * holding.avgPrice
        totalValue += currentValue
        totalCost += cost
        dayChange += holding.quantity * quote.change
      }
    })

    const totalGain = totalValue - totalCost
    const percentGain = totalCost > 0 ? (totalGain / totalCost) * 100 : 0
    const dayChangePercent = totalValue > 0 ? (dayChange / (totalValue - dayChange)) * 100 : 0

    return {
      totalValue,
      totalCost,
      totalGain,
      percentGain,
      dayChange,
      dayChangePercent,
    }
  }, [holdings, quotes])

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value)
  }

  const formatPercent = (value) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
  }

  const stats = [
    {
      label: 'Portfolio Value',
      value: formatCurrency(summary.totalValue),
      change: null,
    },
    {
      label: 'Total Gain/Loss',
      value: formatCurrency(summary.totalGain),
      change: formatPercent(summary.percentGain),
      isPositive: summary.totalGain >= 0,
    },
    {
      label: "Today's Change",
      value: formatCurrency(summary.dayChange),
      change: formatPercent(summary.dayChangePercent),
      isPositive: summary.dayChange >= 0,
    },
    {
      label: 'Total Invested',
      value: formatCurrency(summary.totalCost),
      change: null,
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <div key={index} className="card">
          <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
          <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
          {stat.change && (
            <p
              className={`text-sm mt-1 ${
                stat.isPositive ? 'text-success' : 'text-danger'
              }`}
            >
              {stat.change}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}
