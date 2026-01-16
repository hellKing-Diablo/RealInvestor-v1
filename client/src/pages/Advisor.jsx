import { useMemo } from 'react'
import Layout from '../components/dashboard/Layout'
import AdvisorChat from '../components/advisor/AdvisorChat'
import { usePortfolio } from '../hooks/usePortfolio'
import { useMultipleQuotes } from '../hooks/useMarketData'
import { useAuth } from '../context/AuthContext'

export default function Advisor() {
  const { userProfile } = useAuth()
  const { data: portfolio } = usePortfolio()

  const symbols = useMemo(() => {
    return portfolio?.holdings?.map((h) => h.symbol) || []
  }, [portfolio])

  const { data: quotes } = useMultipleQuotes(symbols)

  const insights = [
    {
      title: 'Portfolio Diversification',
      description: 'Your portfolio is concentrated in technology stocks. Consider diversifying.',
      type: 'warning',
    },
    {
      title: 'Tax-Loss Harvesting Opportunity',
      description: 'You have unrealized losses that could offset gains.',
      type: 'info',
    },
    {
      title: 'Market Trend',
      description: 'Markets are showing bullish momentum this week.',
      type: 'success',
    },
  ]

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Financial Advisor</h1>
          <p className="text-gray-600">
            Get personalized investment advice powered by AI
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card">
            <AdvisorChat portfolio={portfolio?.holdings} quotes={quotes} />
          </div>

          <div className="space-y-6">
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Profile</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">Risk Appetite</span>
                  <span className="font-medium text-gray-900 capitalize">
                    {userProfile?.riskAppetite || 'Moderate'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Holdings</span>
                  <span className="font-medium text-gray-900">
                    {portfolio?.holdings?.length || 0} stocks
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Goals</span>
                  <span className="font-medium text-gray-900">
                    {userProfile?.financialGoals?.length || 0} set
                  </span>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Insights</h3>
              <div className="space-y-3">
                {insights.map((insight, index) => (
                  <div
                    key={index}
                    className={`p-3 rounded-lg ${
                      insight.type === 'warning'
                        ? 'bg-yellow-50 border border-yellow-200'
                        : insight.type === 'success'
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-blue-50 border border-blue-200'
                    }`}
                  >
                    <p className="font-medium text-gray-900 text-sm">{insight.title}</p>
                    <p className="text-sm text-gray-600 mt-1">{insight.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                What I Can Help With
              </h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-success mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Portfolio analysis and recommendations
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-success mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Tax optimization strategies
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-success mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Market insights and trends
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-success mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Investment education
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-success mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Regulatory compliance guidance
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
