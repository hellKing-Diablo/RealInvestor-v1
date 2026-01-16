import { Router } from 'express'
import { chat, getAdvice } from '../services/gemini.js'
import { db, firebaseInitialized } from '../index.js'
import { authMiddleware, optionalAuth } from '../middleware/authMiddleware.js'

const router = Router()

// Demo holdings data
const demoHoldings = [
  { symbol: 'AAPL', shares: 10, avgPrice: 150.00 },
  { symbol: 'GOOGL', shares: 5, avgPrice: 140.00 },
  { symbol: 'MSFT', shares: 8, avgPrice: 380.00 },
  { symbol: 'AMZN', shares: 12, avgPrice: 175.00 },
  { symbol: 'TSLA', shares: 15, avgPrice: 200.00 },
]

// Chat with AI advisor
router.post('/chat', optionalAuth, async (req, res) => {
  try {
    const { message, context } = req.body

    if (!message) {
      return res.status(400).json({ error: 'Message is required' })
    }

    const response = await chat(message, context)

    res.json({ message: response })
  } catch (error) {
    console.error('Chat error:', error.message)
    res.status(500).json({ error: 'Failed to get response from AI advisor' })
  }
})

// Get specific type of advice
router.get('/advice/:type', authMiddleware, async (req, res) => {
  try {
    const { type } = req.params
    const validTypes = ['portfolio', 'tax', 'market', 'rebalancing']

    if (!validTypes.includes(type)) {
      return res.status(400).json({
        error: 'Invalid advice type',
        validTypes,
      })
    }

    let portfolio = []
    let userProfile = {}

    // Demo mode
    if (!firebaseInitialized) {
      portfolio = demoHoldings
      userProfile = { riskAppetite: 'moderate', financialGoals: ['Retirement', 'Wealth building'] }
    } else {
      // Get user's portfolio for context
      const holdingsRef = db.collection('users').doc(req.user.uid).collection('holdings')
      const snapshot = await holdingsRef.get()

      snapshot.forEach((doc) => {
        const data = doc.data()
        portfolio.push({
          symbol: data.symbol,
          shares: data.quantity,
          avgPrice: data.avgPrice,
        })
      })

      // Get user profile for risk appetite
      const userDoc = await db.collection('users').doc(req.user.uid).get()
      userProfile = userDoc.exists ? userDoc.data() : {}
    }

    const context = {
      portfolio,
      riskAppetite: userProfile.riskAppetite,
      financialGoals: userProfile.financialGoals,
    }

    const advice = await getAdvice(type, context)

    res.json({ type, advice })
  } catch (error) {
    console.error('Get advice error:', error.message)
    res.status(500).json({ error: 'Failed to get advice' })
  }
})

// Market insights
router.get('/insights', optionalAuth, async (req, res) => {
  try {
    const insights = [
      {
        id: 1,
        type: 'market',
        title: 'Market Overview',
        content: 'Markets are showing mixed signals with technology leading gains.',
        sentiment: 'neutral',
        timestamp: new Date().toISOString(),
      },
      {
        id: 2,
        type: 'opportunity',
        title: 'Sector Rotation',
        content: 'Consider rebalancing towards defensive sectors amid uncertainty.',
        sentiment: 'cautious',
        timestamp: new Date().toISOString(),
      },
      {
        id: 3,
        type: 'risk',
        title: 'Interest Rate Watch',
        content: 'Fed policy decisions may impact growth stocks significantly.',
        sentiment: 'warning',
        timestamp: new Date().toISOString(),
      },
    ]

    res.json(insights)
  } catch (error) {
    console.error('Get insights error:', error.message)
    res.status(500).json({ error: 'Failed to get insights' })
  }
})

export default router
