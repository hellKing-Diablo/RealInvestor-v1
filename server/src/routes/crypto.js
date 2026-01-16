import { Router } from 'express'
import {
  getTopCryptos,
  getCryptoPrice,
  getCryptoHistory,
  searchCrypto,
  getGlobalStats,
} from '../services/cryptoData.js'

const router = Router()

// Get top cryptocurrencies
router.get('/top', async (req, res) => {
  try {
    const { limit = 20 } = req.query
    const data = await getTopCryptos(parseInt(limit))
    res.json(data)
  } catch (error) {
    console.error('Top cryptos error:', error.message)
    res.status(500).json({ error: 'Failed to get top cryptocurrencies' })
  }
})

// Get global market stats
router.get('/global', async (req, res) => {
  try {
    const data = await getGlobalStats()
    res.json(data)
  } catch (error) {
    console.error('Global stats error:', error.message)
    res.status(500).json({ error: 'Failed to get global stats' })
  }
})

// Search cryptocurrencies
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query
    if (!q || q.length < 1) {
      return res.json([])
    }
    const data = await searchCrypto(q)
    res.json(data)
  } catch (error) {
    console.error('Search crypto error:', error.message)
    res.status(500).json({ error: 'Failed to search cryptocurrencies' })
  }
})

// Get single cryptocurrency price
router.get('/price/:coinId', async (req, res) => {
  try {
    const { coinId } = req.params
    const data = await getCryptoPrice(coinId)
    if (!data) {
      return res.status(404).json({ error: 'Cryptocurrency not found' })
    }
    res.json(data)
  } catch (error) {
    console.error('Crypto price error:', error.message)
    res.status(500).json({ error: 'Failed to get cryptocurrency price' })
  }
})

// Get cryptocurrency price history
router.get('/history/:coinId', async (req, res) => {
  try {
    const { coinId } = req.params
    const { days = 30 } = req.query
    const data = await getCryptoHistory(coinId, parseInt(days))
    res.json(data)
  } catch (error) {
    console.error('Crypto history error:', error.message)
    res.status(500).json({ error: 'Failed to get cryptocurrency history' })
  }
})

export default router
