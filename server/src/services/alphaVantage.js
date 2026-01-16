import axios from 'axios'

const API_KEY = process.env.ALPHA_VANTAGE_API_KEY || 'demo'
const BASE_URL = 'https://www.alphavantage.co/query'

const cache = new Map()
const CACHE_TTL = 60 * 1000 // 1 minute

function getCached(key) {
  const item = cache.get(key)
  if (item && Date.now() - item.timestamp < CACHE_TTL) {
    return item.data
  }
  cache.delete(key)
  return null
}

function setCache(key, data) {
  cache.set(key, { data, timestamp: Date.now() })
}

export async function searchStocks(query) {
  const cacheKey = `search:${query}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'SYMBOL_SEARCH',
        keywords: query,
        apikey: API_KEY,
      },
    })

    const matches = response.data.bestMatches || []
    const results = matches.map((match) => ({
      symbol: match['1. symbol'],
      name: match['2. name'],
      type: match['3. type'],
      region: match['4. region'],
      currency: match['8. currency'],
    }))

    setCache(cacheKey, results)
    return results
  } catch (error) {
    console.error('Alpha Vantage search error:', error.message)
    throw error
  }
}

export async function getQuote(symbol) {
  const cacheKey = `quote:${symbol}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'GLOBAL_QUOTE',
        symbol,
        apikey: API_KEY,
      },
    })

    const quote = response.data['Global Quote']
    if (!quote || Object.keys(quote).length === 0) {
      return generateMockQuote(symbol)
    }

    const result = {
      symbol: quote['01. symbol'],
      price: parseFloat(quote['05. price']),
      change: parseFloat(quote['09. change']),
      changePercent: parseFloat(quote['10. change percent']?.replace('%', '')),
      open: parseFloat(quote['02. open']),
      high: parseFloat(quote['03. high']),
      low: parseFloat(quote['04. low']),
      volume: parseInt(quote['06. volume']),
      previousClose: parseFloat(quote['08. previous close']),
    }

    setCache(cacheKey, result)
    return result
  } catch (error) {
    console.error('Alpha Vantage quote error:', error.message)
    return generateMockQuote(symbol)
  }
}

export async function getHistoricalData(symbol, interval = 'daily') {
  const cacheKey = `history:${symbol}:${interval}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const functionName =
      interval === 'daily'
        ? 'TIME_SERIES_DAILY'
        : interval === 'weekly'
        ? 'TIME_SERIES_WEEKLY'
        : 'TIME_SERIES_MONTHLY'

    const response = await axios.get(BASE_URL, {
      params: {
        function: functionName,
        symbol,
        outputsize: 'compact',
        apikey: API_KEY,
      },
    })

    const timeSeriesKey = Object.keys(response.data).find((key) =>
      key.includes('Time Series')
    )

    if (!timeSeriesKey) {
      return generateMockHistory(symbol)
    }

    const timeSeries = response.data[timeSeriesKey]
    const results = Object.entries(timeSeries)
      .slice(0, 100)
      .map(([date, values]) => ({
        date,
        open: parseFloat(values['1. open']),
        high: parseFloat(values['2. high']),
        low: parseFloat(values['3. low']),
        close: parseFloat(values['4. close']),
        volume: parseInt(values['5. volume']),
      }))
      .reverse()

    setCache(cacheKey, results)
    return results
  } catch (error) {
    console.error('Alpha Vantage history error:', error.message)
    return generateMockHistory(symbol)
  }
}

export async function getMultipleQuotes(symbols) {
  const results = {}
  await Promise.all(
    symbols.map(async (symbol) => {
      results[symbol] = await getQuote(symbol)
    })
  )
  return results
}

function generateMockQuote(symbol) {
  const basePrice = Math.random() * 200 + 50
  const change = (Math.random() - 0.5) * 10
  return {
    symbol,
    price: basePrice,
    change,
    changePercent: (change / basePrice) * 100,
    open: basePrice - Math.random() * 5,
    high: basePrice + Math.random() * 10,
    low: basePrice - Math.random() * 10,
    volume: Math.floor(Math.random() * 10000000),
    previousClose: basePrice - change,
    week52High: basePrice * 1.3,
    week52Low: basePrice * 0.7,
  }
}

function generateMockHistory(symbol) {
  const data = []
  let price = Math.random() * 150 + 100
  const now = new Date()

  for (let i = 30; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    price = price * (1 + (Math.random() - 0.48) * 0.03)

    data.push({
      date: date.toISOString().split('T')[0],
      open: price * (1 - Math.random() * 0.02),
      high: price * (1 + Math.random() * 0.03),
      low: price * (1 - Math.random() * 0.03),
      close: price,
      volume: Math.floor(Math.random() * 10000000),
    })
  }

  return data
}
