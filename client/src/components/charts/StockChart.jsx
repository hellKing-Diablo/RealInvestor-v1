import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { format } from 'date-fns'

export default function StockChart({ data, symbol }) {
  const formatPrice = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value)
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200">
          <p className="text-sm text-gray-500 mb-1">
            {format(new Date(label), 'MMM d, yyyy')}
          </p>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="text-gray-500">Open:</span>{' '}
              <span className="font-medium">{formatPrice(payload[0].payload.open)}</span>
            </p>
            <p className="text-sm">
              <span className="text-gray-500">High:</span>{' '}
              <span className="font-medium">{formatPrice(payload[0].payload.high)}</span>
            </p>
            <p className="text-sm">
              <span className="text-gray-500">Low:</span>{' '}
              <span className="font-medium">{formatPrice(payload[0].payload.low)}</span>
            </p>
            <p className="text-sm">
              <span className="text-gray-500">Close:</span>{' '}
              <span className="font-bold">{formatPrice(payload[0].payload.close)}</span>
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-gray-500">
        No data available for {symbol}
      </div>
    )
  }

  const startPrice = data[0]?.close || 0
  const endPrice = data[data.length - 1]?.close || 0
  const isPositive = endPrice >= startPrice

  return (
    <div className="h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
          <defs>
            <linearGradient id={`gradient-${symbol}`} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor={isPositive ? '#10b981' : '#ef4444'}
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor={isPositive ? '#10b981' : '#ef4444'}
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="date"
            tickFormatter={(date) => format(new Date(date), 'MMM d')}
            tick={{ fontSize: 12 }}
            stroke="#9ca3af"
          />
          <YAxis
            tickFormatter={formatPrice}
            tick={{ fontSize: 12 }}
            stroke="#9ca3af"
            width={80}
            domain={['dataMin - 5', 'dataMax + 5']}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="close"
            stroke={isPositive ? '#10b981' : '#ef4444'}
            strokeWidth={2}
            fill={`url(#gradient-${symbol})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
