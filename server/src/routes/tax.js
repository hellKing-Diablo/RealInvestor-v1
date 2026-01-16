import { Router } from 'express'
import { db, firebaseInitialized } from '../index.js'
import { authMiddleware } from '../middleware/authMiddleware.js'
import {
  calculateCapitalGains,
  estimateTaxLiability,
  identifyHarvestingOpportunities,
  generateTaxSummary,
} from '../services/taxCalculator.js'
import { getMultipleQuotes } from '../services/marketData.js'

const router = Router()

// Demo holdings data
const demoHoldings = [
  { id: '1', symbol: 'AAPL', name: 'Apple Inc.', quantity: 10, avgPrice: 150.00, purchaseDate: '2024-01-15' },
  { id: '2', symbol: 'GOOGL', name: 'Alphabet Inc.', quantity: 5, avgPrice: 140.00, purchaseDate: '2024-02-20' },
  { id: '3', symbol: 'MSFT', name: 'Microsoft Corp.', quantity: 8, avgPrice: 380.00, purchaseDate: '2024-03-10' },
  { id: '4', symbol: 'AMZN', name: 'Amazon.com Inc.', quantity: 12, avgPrice: 175.00, purchaseDate: '2024-04-05' },
  { id: '5', symbol: 'TSLA', name: 'Tesla Inc.', quantity: 15, avgPrice: 200.00, purchaseDate: '2023-06-15' },
]

router.use(authMiddleware)

// Calculate taxes for holdings
router.post('/calculate', async (req, res) => {
  try {
    const { holdings, annualIncome } = req.body

    if (!holdings || !Array.isArray(holdings)) {
      return res.status(400).json({ error: 'Holdings array is required' })
    }

    // Get current quotes
    const symbols = holdings.map((h) => h.symbol)
    const quotes = await getMultipleQuotes(symbols)

    const summary = generateTaxSummary(holdings, quotes, annualIncome || 75000)

    res.json(summary)
  } catch (error) {
    console.error('Calculate tax error:', error.message)
    res.status(500).json({ error: 'Failed to calculate taxes' })
  }
})

// Get tax summary for year
router.get('/summary/:year', async (req, res) => {
  try {
    const { year } = req.params
    const currentYear = new Date().getFullYear()

    if (parseInt(year) > currentYear) {
      return res.status(400).json({ error: 'Invalid year' })
    }

    let holdings = []

    // Demo mode
    if (!firebaseInitialized) {
      holdings = demoHoldings
    } else {
      // Get user's holdings from Firestore
      const holdingsRef = db.collection('users').doc(req.user.uid).collection('holdings')
      const snapshot = await holdingsRef.get()

      snapshot.forEach((doc) => {
        holdings.push({ id: doc.id, ...doc.data() })
      })
    }

    if (holdings.length === 0) {
      return res.json({
        year: parseInt(year),
        capitalGains: {
          shortTermGains: 0,
          shortTermLosses: 0,
          longTermGains: 0,
          longTermLosses: 0,
          totalUnrealizedGain: 0,
          holdings: [],
        },
        taxLiability: {
          netShortTermGain: 0,
          netLongTermGain: 0,
          shortTermTax: 0,
          longTermTax: 0,
          totalEstimatedTax: 0,
          effectiveRate: 0,
        },
        harvestingOpportunities: [],
        recommendations: [],
      })
    }

    // Get current quotes
    const symbols = holdings.map((h) => h.symbol)
    const quotes = await getMultipleQuotes(symbols)

    // Get annual income (default to 75000)
    const annualIncome = 75000

    const summary = generateTaxSummary(holdings, quotes, annualIncome)

    res.json({
      year: parseInt(year),
      ...summary,
    })
  } catch (error) {
    console.error('Get tax summary error:', error.message)
    res.status(500).json({ error: 'Failed to get tax summary' })
  }
})

// Get harvesting opportunities
router.get('/harvesting', async (req, res) => {
  try {
    let holdings = []

    // Demo mode
    if (!firebaseInitialized) {
      holdings = demoHoldings
    } else {
      const holdingsRef = db.collection('users').doc(req.user.uid).collection('holdings')
      const snapshot = await holdingsRef.get()

      snapshot.forEach((doc) => {
        holdings.push({ id: doc.id, ...doc.data() })
      })
    }

    if (holdings.length === 0) {
      return res.json({ opportunities: [] })
    }

    const symbols = holdings.map((h) => h.symbol)
    const quotes = await getMultipleQuotes(symbols)

    const opportunities = identifyHarvestingOpportunities(holdings, quotes)

    res.json({ opportunities })
  } catch (error) {
    console.error('Get harvesting opportunities error:', error.message)
    res.status(500).json({ error: 'Failed to get harvesting opportunities' })
  }
})

// Tax rates reference
router.get('/rates', (req, res) => {
  res.json({
    year: 2024,
    shortTerm: {
      description: 'Taxed as ordinary income',
      brackets: [
        { range: '$0 - $11,600', rate: '10%' },
        { range: '$11,600 - $47,150', rate: '12%' },
        { range: '$47,150 - $100,525', rate: '22%' },
        { range: '$100,525 - $191,950', rate: '24%' },
        { range: '$191,950 - $243,725', rate: '32%' },
        { range: '$243,725 - $609,350', rate: '35%' },
        { range: '$609,350+', rate: '37%' },
      ],
    },
    longTerm: {
      description: 'Preferential rates for assets held > 1 year',
      brackets: [
        { range: '$0 - $47,025', rate: '0%' },
        { range: '$47,025 - $518,900', rate: '15%' },
        { range: '$518,900+', rate: '20%' },
      ],
    },
    niit: {
      description: 'Net Investment Income Tax',
      threshold: '$200,000 (single) / $250,000 (married)',
      rate: '3.8%',
    },
  })
})

export default router
