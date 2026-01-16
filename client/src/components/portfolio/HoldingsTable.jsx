import { useState } from 'react'
import { useDeleteHolding } from '../../hooks/usePortfolio'

export default function HoldingsTable({ holdings, quotes, onEdit }) {
  const [deletingId, setDeletingId] = useState(null)
  const deleteHolding = useDeleteHolding()

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to remove this holding?')) {
      setDeletingId(id)
      await deleteHolding.mutateAsync(id)
      setDeletingId(null)
    }
  }

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value)
  }

  const formatPercent = (value) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`
  }

  if (!holdings || holdings.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>No holdings yet. Add your first stock to get started.</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Symbol</th>
            <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Shares</th>
            <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Avg Cost</th>
            <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Price</th>
            <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Value</th>
            <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Gain/Loss</th>
            <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Today</th>
            <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
          </tr>
        </thead>
        <tbody>
          {holdings.map((holding) => {
            const quote = quotes?.[holding.symbol]
            const currentPrice = quote?.price || 0
            const currentValue = holding.quantity * currentPrice
            const costBasis = holding.quantity * holding.avgPrice
            const gain = currentValue - costBasis
            const gainPercent = costBasis > 0 ? (gain / costBasis) * 100 : 0
            const dayChange = quote?.change || 0
            const dayChangePercent = quote?.changePercent || 0

            return (
              <tr key={holding.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-4 px-4">
                  <div>
                    <p className="font-medium text-gray-900">{holding.symbol}</p>
                    <p className="text-sm text-gray-500">{holding.name}</p>
                  </div>
                </td>
                <td className="text-right py-4 px-4 text-gray-900">
                  {holding.quantity.toFixed(4)}
                </td>
                <td className="text-right py-4 px-4 text-gray-900">
                  {formatCurrency(holding.avgPrice)}
                </td>
                <td className="text-right py-4 px-4 text-gray-900">
                  {formatCurrency(currentPrice)}
                </td>
                <td className="text-right py-4 px-4 font-medium text-gray-900">
                  {formatCurrency(currentValue)}
                </td>
                <td className="text-right py-4 px-4">
                  <div className={gain >= 0 ? 'text-success' : 'text-danger'}>
                    <p className="font-medium">{formatCurrency(gain)}</p>
                    <p className="text-sm">{formatPercent(gainPercent)}</p>
                  </div>
                </td>
                <td className="text-right py-4 px-4">
                  <div className={dayChange >= 0 ? 'text-success' : 'text-danger'}>
                    <p className="font-medium">{formatCurrency(dayChange * holding.quantity)}</p>
                    <p className="text-sm">{formatPercent(dayChangePercent)}</p>
                  </div>
                </td>
                <td className="text-right py-4 px-4">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => onEdit(holding)}
                      className="text-primary-600 hover:text-primary-700"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDelete(holding.id)}
                      disabled={deletingId === holding.id}
                      className="text-danger hover:text-red-700 disabled:opacity-50"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
