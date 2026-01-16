import axios from 'axios'

// Cache to reduce API calls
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

// Yahoo Finance API endpoints
const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance'
const YAHOO_SEARCH = 'https://query1.finance.yahoo.com/v1/finance/search'

export async function searchStocks(query) {
  const cacheKey = `search:${query}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(YAHOO_SEARCH, {
      params: {
        q: query,
        quotesCount: 10,
        newsCount: 0,
        enableFuzzyQuery: false,
        quotesQueryId: 'tss_match_phrase_query',
      },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    })

    const quotes = response.data.quotes || []
    const results = quotes
      .filter(q => q.quoteType === 'EQUITY' || q.quoteType === 'ETF')
      .map(q => ({
        symbol: q.symbol,
        name: q.shortname || q.longname || q.symbol,
        type: q.quoteType,
        exchange: q.exchange,
      }))

    setCache(cacheKey, results)
    return results
  } catch (error) {
    console.error('Yahoo search error:', error.message)
    return []
  }
}

export async function getQuote(symbol) {
  const cacheKey = `quote:${symbol}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(`${YAHOO_BASE}/chart/${symbol}`, {
      params: {
        interval: '1d',
        range: '1d',
      },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    })

    const result = response.data.chart.result[0]
    const meta = result.meta
    const quote = result.indicators.quote[0]

    const currentPrice = meta.regularMarketPrice
    const previousClose = meta.previousClose || meta.chartPreviousClose
    const change = currentPrice - previousClose
    const changePercent = (change / previousClose) * 100

    const data = {
      symbol: meta.symbol,
      price: currentPrice,
      change: change,
      changePercent: changePercent,
      open: quote.open?.[0] || meta.regularMarketPrice,
      high: quote.high?.[0] || meta.regularMarketPrice,
      low: quote.low?.[0] || meta.regularMarketPrice,
      volume: quote.volume?.[0] || 0,
      previousClose: previousClose,
      week52High: meta.fiftyTwoWeekHigh,
      week52Low: meta.fiftyTwoWeekLow,
      marketCap: meta.marketCap,
      name: meta.shortName || meta.longName || symbol,
    }

    setCache(cacheKey, data)
    return data
  } catch (error) {
    console.error(`Yahoo quote error for ${symbol}:`, error.message)
    return generateMockQuote(symbol)
  }
}

export async function getHistoricalData(symbol, interval = 'daily') {
  const cacheKey = `history:${symbol}:${interval}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    // Map interval to Yahoo Finance parameters
    const rangeMap = {
      daily: { interval: '1d', range: '3mo' },
      weekly: { interval: '1wk', range: '1y' },
      monthly: { interval: '1mo', range: '5y' },
    }

    const params = rangeMap[interval] || rangeMap.daily

    const response = await axios.get(`${YAHOO_BASE}/chart/${symbol}`, {
      params: {
        interval: params.interval,
        range: params.range,
      },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    })

    const result = response.data.chart.result[0]
    const timestamps = result.timestamp
    const quote = result.indicators.quote[0]

    const data = timestamps.map((timestamp, i) => ({
      date: new Date(timestamp * 1000).toISOString().split('T')[0],
      open: quote.open[i],
      high: quote.high[i],
      low: quote.low[i],
      close: quote.close[i],
      volume: quote.volume[i],
    })).filter(d => d.close !== null)

    setCache(cacheKey, data)
    return data
  } catch (error) {
    console.error(`Yahoo history error for ${symbol}:`, error.message)
    return generateMockHistory(symbol)
  }
}

export async function getMultipleQuotes(symbols) {
  const results = {}

  // Fetch quotes in parallel
  await Promise.all(
    symbols.map(async (symbol) => {
      try {
        results[symbol] = await getQuote(symbol)
      } catch (error) {
        results[symbol] = generateMockQuote(symbol)
      }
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

  for (let i = 90; i >= 0; i--) {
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
