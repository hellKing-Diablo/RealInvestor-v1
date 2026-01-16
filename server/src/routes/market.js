import { Router } from 'express'
import {
  searchStocks,
  getQuote,
  getHistoricalData,
  getMultipleQuotes,
} from '../services/marketData.js'

const router = Router()

// Search stocks
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query
    if (!q || q.length < 1) {
      return res.json([])
    }

    const results = await searchStocks(q)
    res.json(results)
  } catch (error) {
    console.error('Search error:', error.message)
    res.status(500).json({ error: 'Failed to search stocks' })
  }
})

// Get stock quote
router.get('/quote/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params
    const quote = await getQuote(symbol.toUpperCase())
    res.json(quote)
  } catch (error) {
    console.error('Quote error:', error.message)
    res.status(500).json({ error: 'Failed to get quote' })
  }
})

// Get multiple quotes
router.get('/quotes', async (req, res) => {
  try {
    const { symbols } = req.query
    if (!symbols) {
      return res.json({})
    }

    const symbolList = symbols.split(',').map((s) => s.trim().toUpperCase())
    const quotes = await getMultipleQuotes(symbolList)
    res.json(quotes)
  } catch (error) {
    console.error('Quotes error:', error.message)
    res.status(500).json({ error: 'Failed to get quotes' })
  }
})

// Get historical data
router.get('/history/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params
    const { interval = 'daily' } = req.query
    const data = await getHistoricalData(symbol.toUpperCase(), interval)
    res.json(data)
  } catch (error) {
    console.error('History error:', error.message)
    res.status(500).json({ error: 'Failed to get historical data' })
  }
})

export default router
