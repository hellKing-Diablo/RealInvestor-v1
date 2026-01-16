import { useState, useEffect } from 'react'
import { useAddHolding, useUpdateHolding } from '../../hooks/usePortfolio'
import { useStockSearch } from '../../hooks/useMarketData'

export default function AddHoldingModal({ isOpen, onClose, editHolding }) {
  const [formData, setFormData] = useState({
    symbol: '',
    name: '',
    quantity: '',
    avgPrice: '',
    purchaseDate: new Date().toISOString().split('T')[0],
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [showResults, setShowResults] = useState(false)
  const [error, setError] = useState('')

  const addHolding = useAddHolding()
  const updateHolding = useUpdateHolding()
  const { data: searchResults } = useStockSearch(searchQuery)

  useEffect(() => {
    if (editHolding) {
      setFormData({
        symbol: editHolding.symbol,
        name: editHolding.name || '',
        quantity: editHolding.quantity.toString(),
        avgPrice: editHolding.avgPrice.toString(),
        purchaseDate: editHolding.purchaseDate || new Date().toISOString().split('T')[0],
      })
    } else {
      setFormData({
        symbol: '',
        name: '',
        quantity: '',
        avgPrice: '',
        purchaseDate: new Date().toISOString().split('T')[0],
      })
    }
  }, [editHolding])

  const handleSelectStock = (result) => {
    setFormData({
      ...formData,
      symbol: result.symbol,
      name: result.name,
    })
    setSearchQuery('')
    setShowResults(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.symbol || !formData.quantity || !formData.avgPrice) {
      setError('Please fill in all required fields')
      return
    }

    const data = {
      symbol: formData.symbol.toUpperCase(),
      name: formData.name,
      quantity: parseFloat(formData.quantity),
      avgPrice: parseFloat(formData.avgPrice),
      purchaseDate: formData.purchaseDate,
    }

    try {
      if (editHolding) {
        await updateHolding.mutateAsync({ id: editHolding.id, data })
      } else {
        await addHolding.mutateAsync(data)
      }
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save holding')
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            {editHolding ? 'Edit Holding' : 'Add New Holding'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-danger px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <label className="label">Stock Symbol</label>
            {editHolding ? (
              <input
                type="text"
                className="input bg-gray-100"
                value={formData.symbol}
                disabled
              />
            ) : (
              <>
                <input
                  type="text"
                  className="input"
                  placeholder="Search or enter symbol..."
                  value={formData.symbol || searchQuery}
                  onChange={(e) => {
                    const value = e.target.value
                    setSearchQuery(value)
                    setFormData({ ...formData, symbol: value.toUpperCase(), name: '' })
                    setShowResults(true)
                  }}
                  onFocus={() => setShowResults(true)}
                />
                {showResults && searchResults?.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-48 overflow-auto">
                    {searchResults.map((result) => (
                      <button
                        key={result.symbol}
                        type="button"
                        className="w-full px-4 py-2 text-left hover:bg-gray-50"
                        onClick={() => handleSelectStock(result)}
                      >
                        <span className="font-medium">{result.symbol}</span>
                        <span className="text-sm text-gray-500 ml-2">{result.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div>
            <label className="label">Company Name</label>
            <input
              type="text"
              className="input"
              placeholder="Company name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Shares</label>
              <input
                type="number"
                className="input"
                placeholder="0.00"
                step="any"
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Avg. Price</label>
              <input
                type="number"
                className="input"
                placeholder="0.00"
                step="any"
                min="0"
                value={formData.avgPrice}
                onChange={(e) => setFormData({ ...formData, avgPrice: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Purchase Date</label>
            <input
              type="date"
              className="input"
              value={formData.purchaseDate}
              onChange={(e) => setFormData({ ...formData, purchaseDate: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex-1"
              disabled={addHolding.isPending || updateHolding.isPending}
            >
              {addHolding.isPending || updateHolding.isPending
                ? 'Saving...'
                : editHolding
                ? 'Update'
                : 'Add Holding'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
