import axios from 'axios'

const COINGECKO_BASE = 'https://api.coingecko.com/api/v3'

// Cache to reduce API calls
const cache = new Map()
const CACHE_TTL = 30 * 1000 // 30 seconds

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

// Popular crypto IDs for CoinGecko
const CRYPTO_IDS = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  BNB: 'binancecoin',
  XRP: 'ripple',
  ADA: 'cardano',
  DOGE: 'dogecoin',
  SOL: 'solana',
  DOT: 'polkadot',
  MATIC: 'matic-network',
  LTC: 'litecoin',
  SHIB: 'shiba-inu',
  AVAX: 'avalanche-2',
  LINK: 'chainlink',
  UNI: 'uniswap',
  ATOM: 'cosmos',
}

export async function getTopCryptos(limit = 20) {
  const cacheKey = `top-cryptos:${limit}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(`${COINGECKO_BASE}/coins/markets`, {
      params: {
        vs_currency: 'usd',
        order: 'market_cap_desc',
        per_page: limit,
        page: 1,
        sparkline: true,
        price_change_percentage: '1h,24h,7d',
      },
    })

    const data = response.data.map((coin) => ({
      id: coin.id,
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      image: coin.image,
      price: coin.current_price,
      marketCap: coin.market_cap,
      marketCapRank: coin.market_cap_rank,
      volume24h: coin.total_volume,
      change1h: coin.price_change_percentage_1h_in_currency,
      change24h: coin.price_change_percentage_24h,
      change7d: coin.price_change_percentage_7d_in_currency,
      high24h: coin.high_24h,
      low24h: coin.low_24h,
      ath: coin.ath,
      athDate: coin.ath_date,
      athChangePercent: coin.ath_change_percentage,
      circulatingSupply: coin.circulating_supply,
      totalSupply: coin.total_supply,
      sparkline: coin.sparkline_in_7d?.price || [],
    }))

    setCache(cacheKey, data)
    return data
  } catch (error) {
    console.error('CoinGecko top cryptos error:', error.message)
    return generateMockCryptos(limit)
  }
}

export async function getCryptoPrice(coinId) {
  const cacheKey = `crypto:${coinId}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(`${COINGECKO_BASE}/coins/${coinId}`, {
      params: {
        localization: false,
        tickers: false,
        community_data: false,
        developer_data: false,
      },
    })

    const coin = response.data
    const data = {
      id: coin.id,
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      image: coin.image?.large,
      price: coin.market_data?.current_price?.usd,
      marketCap: coin.market_data?.market_cap?.usd,
      marketCapRank: coin.market_cap_rank,
      volume24h: coin.market_data?.total_volume?.usd,
      change1h: coin.market_data?.price_change_percentage_1h_in_currency?.usd,
      change24h: coin.market_data?.price_change_percentage_24h,
      change7d: coin.market_data?.price_change_percentage_7d,
      change30d: coin.market_data?.price_change_percentage_30d,
      high24h: coin.market_data?.high_24h?.usd,
      low24h: coin.market_data?.low_24h?.usd,
      ath: coin.market_data?.ath?.usd,
      athDate: coin.market_data?.ath_date?.usd,
      athChangePercent: coin.market_data?.ath_change_percentage?.usd,
      atl: coin.market_data?.atl?.usd,
      atlDate: coin.market_data?.atl_date?.usd,
      circulatingSupply: coin.market_data?.circulating_supply,
      totalSupply: coin.market_data?.total_supply,
      maxSupply: coin.market_data?.max_supply,
      description: coin.description?.en?.split('.')[0] + '.',
    }

    setCache(cacheKey, data)
    return data
  } catch (error) {
    console.error(`CoinGecko price error for ${coinId}:`, error.message)
    return null
  }
}

export async function getCryptoHistory(coinId, days = 30) {
  const cacheKey = `crypto-history:${coinId}:${days}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(`${COINGECKO_BASE}/coins/${coinId}/market_chart`, {
      params: {
        vs_currency: 'usd',
        days: days,
      },
    })

    const data = response.data.prices.map(([timestamp, price]) => ({
      date: new Date(timestamp).toISOString().split('T')[0],
      timestamp,
      price,
    }))

    setCache(cacheKey, data)
    return data
  } catch (error) {
    console.error(`CoinGecko history error for ${coinId}:`, error.message)
    return generateMockHistory()
  }
}

export async function searchCrypto(query) {
  const cacheKey = `crypto-search:${query}`
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(`${COINGECKO_BASE}/search`, {
      params: { query },
    })

    const data = response.data.coins.slice(0, 10).map((coin) => ({
      id: coin.id,
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      image: coin.thumb,
      marketCapRank: coin.market_cap_rank,
    }))

    setCache(cacheKey, data)
    return data
  } catch (error) {
    console.error('CoinGecko search error:', error.message)
    return []
  }
}

export async function getGlobalStats() {
  const cacheKey = 'global-stats'
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const response = await axios.get(`${COINGECKO_BASE}/global`)

    const data = {
      totalMarketCap: response.data.data.total_market_cap?.usd,
      totalVolume24h: response.data.data.total_volume?.usd,
      btcDominance: response.data.data.market_cap_percentage?.btc,
      ethDominance: response.data.data.market_cap_percentage?.eth,
      activeCryptos: response.data.data.active_cryptocurrencies,
      markets: response.data.data.markets,
      marketCapChange24h: response.data.data.market_cap_change_percentage_24h_usd,
    }

    setCache(cacheKey, data)
    return data
  } catch (error) {
    console.error('CoinGecko global stats error:', error.message)
    return null
  }
}

function generateMockCryptos(limit) {
  const mockData = [
    { symbol: 'BTC', name: 'Bitcoin', price: 67500 },
    { symbol: 'ETH', name: 'Ethereum', price: 3450 },
    { symbol: 'BNB', name: 'BNB', price: 580 },
    { symbol: 'SOL', name: 'Solana', price: 145 },
    { symbol: 'XRP', name: 'XRP', price: 0.52 },
    { symbol: 'DOGE', name: 'Dogecoin', price: 0.12 },
    { symbol: 'ADA', name: 'Cardano', price: 0.45 },
    { symbol: 'AVAX', name: 'Avalanche', price: 35 },
  ]

  return mockData.slice(0, limit).map((coin, i) => ({
    id: coin.name.toLowerCase(),
    symbol: coin.symbol,
    name: coin.name,
    price: coin.price * (1 + (Math.random() - 0.5) * 0.02),
    marketCapRank: i + 1,
    change24h: (Math.random() - 0.5) * 10,
    change7d: (Math.random() - 0.5) * 20,
    volume24h: Math.random() * 1000000000,
    marketCap: Math.random() * 100000000000,
  }))
}

function generateMockHistory() {
  const data = []
  let price = 50000
  const now = Date.now()

  for (let i = 30; i >= 0; i--) {
    price = price * (1 + (Math.random() - 0.48) * 0.05)
    data.push({
      date: new Date(now - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      timestamp: now - i * 24 * 60 * 60 * 1000,
      price,
    })
  }

  return data
}
