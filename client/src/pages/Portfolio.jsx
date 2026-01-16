import { useState, useMemo } from 'react'
import Layout from '../components/dashboard/Layout'
import PortfolioSummary from '../components/dashboard/PortfolioSummary'
import HoldingsTable from '../components/portfolio/HoldingsTable'
import AddHoldingModal from '../components/portfolio/AddHoldingModal'
import AllocationChart from '../components/charts/AllocationChart'
import { usePortfolio } from '../hooks/usePortfolio'
import { useMultipleQuotes } from '../hooks/useMarketData'

export default function Portfolio() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editHolding, setEditHolding] = useState(null)

  const { data: portfolio, isLoading } = usePortfolio()

  const symbols = useMemo(() => {
    return portfolio?.holdings?.map((h) => h.symbol) || []
  }, [portfolio])

  const { data: quotes } = useMultipleQuotes(symbols)

  const handleEdit = (holding) => {
    setEditHolding(holding)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditHolding(null)
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Portfolio</h1>
            <p className="text-gray-600">Manage your investment holdings</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="btn btn-primary flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Holding
          </button>
        </div>

        <PortfolioSummary holdings={portfolio?.holdings} quotes={quotes} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Holdings</h3>
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse flex gap-4">
                    <div className="h-10 bg-gray-200 rounded w-20"></div>
                    <div className="h-10 bg-gray-200 rounded flex-1"></div>
                    <div className="h-10 bg-gray-200 rounded w-24"></div>
                  </div>
                ))}
              </div>
            ) : (
              <HoldingsTable
                holdings={portfolio?.holdings}
                quotes={quotes}
                onEdit={handleEdit}
              />
            )}
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Allocation</h3>
            <AllocationChart holdings={portfolio?.holdings} quotes={quotes} />

            <div className="mt-6 pt-6 border-t border-gray-200">
              <h4 className="font-medium text-gray-900 mb-3">Sector Breakdown</h4>
              <div className="space-y-2">
                {['Technology', 'Healthcare', 'Finance', 'Consumer'].map((sector) => (
                  <div key={sector} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{sector}</span>
                    <span className="text-sm font-medium text-gray-900">
                      {Math.floor(Math.random() * 30 + 10)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <AddHoldingModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          editHolding={editHolding}
        />
      </div>
    </Layout>
  )
}
