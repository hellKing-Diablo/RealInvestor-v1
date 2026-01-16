import { useState } from 'react'
import Layout from '../components/dashboard/Layout'
import { useAuth } from '../context/AuthContext'

export default function Settings() {
  const { user, userProfile, updateUserProfile } = useAuth()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')

  const [formData, setFormData] = useState({
    riskAppetite: userProfile?.riskAppetite || 'moderate',
    financialGoals: userProfile?.financialGoals || [],
    investmentHorizon: userProfile?.investmentHorizon || 'medium',
  })

  const [newGoal, setNewGoal] = useState('')

  const handleSave = async () => {
    setLoading(true)
    setSuccess('')
    try {
      await updateUserProfile(formData)
      setSuccess('Settings saved successfully!')
      setTimeout(() => setSuccess(''), 3000)
    } catch (error) {
      console.error('Failed to save settings:', error)
    } finally {
      setLoading(false)
    }
  }

  const addGoal = () => {
    if (newGoal.trim()) {
      setFormData({
        ...formData,
        financialGoals: [...formData.financialGoals, newGoal.trim()],
      })
      setNewGoal('')
    }
  }

  const removeGoal = (index) => {
    setFormData({
      ...formData,
      financialGoals: formData.financialGoals.filter((_, i) => i !== index),
    })
  }

  return (
    <Layout>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600">Manage your profile and preferences</p>
        </div>

        {success && (
          <div className="bg-green-50 text-success px-4 py-3 rounded-lg">
            {success}
          </div>
        )}

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Account</h3>
          <div className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                className="input bg-gray-100"
                value={user?.email || ''}
                disabled
              />
            </div>
            <div>
              <label className="label">Display Name</label>
              <input
                type="text"
                className="input bg-gray-100"
                value={user?.displayName || ''}
                disabled
              />
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Investment Profile
          </h3>
          <div className="space-y-6">
            <div>
              <label className="label">Risk Appetite</label>
              <div className="grid grid-cols-3 gap-3">
                {['conservative', 'moderate', 'aggressive'].map((level) => (
                  <button
                    key={level}
                    onClick={() => setFormData({ ...formData, riskAppetite: level })}
                    className={`p-4 rounded-lg border-2 transition-colors ${
                      formData.riskAppetite === level
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <p className="font-medium text-gray-900 capitalize">{level}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {level === 'conservative' && 'Lower risk, stable returns'}
                      {level === 'moderate' && 'Balanced risk and returns'}
                      {level === 'aggressive' && 'Higher risk, growth focused'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Investment Horizon</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: 'short', label: 'Short-term', desc: 'Less than 3 years' },
                  { value: 'medium', label: 'Medium-term', desc: '3-7 years' },
                  { value: 'long', label: 'Long-term', desc: '7+ years' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() =>
                      setFormData({ ...formData, investmentHorizon: option.value })
                    }
                    className={`p-4 rounded-lg border-2 transition-colors ${
                      formData.investmentHorizon === option.value
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <p className="font-medium text-gray-900">{option.label}</p>
                    <p className="text-xs text-gray-500 mt-1">{option.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Financial Goals</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  className="input flex-1"
                  placeholder="Enter a financial goal..."
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addGoal()}
                />
                <button onClick={addGoal} className="btn btn-primary">
                  Add
                </button>
              </div>
              {formData.financialGoals.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {formData.financialGoals.map((goal, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full text-sm"
                    >
                      {goal}
                      <button
                        onClick={() => removeGoal(index)}
                        className="text-gray-400 hover:text-danger"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No goals set yet</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </Layout>
  )
}
