import { Router } from 'express'
import { db, firebaseInitialized } from '../index.js'
import { authMiddleware } from '../middleware/authMiddleware.js'

const router = Router()

// Demo data for when Firebase is not configured
const demoHoldings = [
  { id: '1', symbol: 'AAPL', name: 'Apple Inc.', quantity: 10, avgPrice: 150.00, purchaseDate: '2024-01-15' },
  { id: '2', symbol: 'GOOGL', name: 'Alphabet Inc.', quantity: 5, avgPrice: 140.00, purchaseDate: '2024-02-20' },
  { id: '3', symbol: 'MSFT', name: 'Microsoft Corp.', quantity: 8, avgPrice: 380.00, purchaseDate: '2024-03-10' },
  { id: '4', symbol: 'AMZN', name: 'Amazon.com Inc.', quantity: 12, avgPrice: 175.00, purchaseDate: '2024-04-05' },
  { id: '5', symbol: 'TSLA', name: 'Tesla Inc.', quantity: 15, avgPrice: 200.00, purchaseDate: '2023-06-15' },
]

// Apply auth middleware to all portfolio routes
router.use(authMiddleware)

// Get user's portfolio
router.get('/', async (req, res) => {
  try {
    // Demo mode
    if (!firebaseInitialized) {
      return res.json({ holdings: demoHoldings })
    }

    const holdingsRef = db.collection('users').doc(req.user.uid).collection('holdings')
    const snapshot = await holdingsRef.orderBy('createdAt', 'desc').get()

    const holdings = []
    snapshot.forEach((doc) => {
      holdings.push({ id: doc.id, ...doc.data() })
    })

    res.json({ holdings })
  } catch (error) {
    console.error('Get portfolio error:', error.message)
    res.status(500).json({ error: 'Failed to get portfolio' })
  }
})

// Add new holding
router.post('/', async (req, res) => {
  try {
    const { symbol, name, quantity, avgPrice, purchaseDate } = req.body

    if (!symbol || !quantity || !avgPrice) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Demo mode
    if (!firebaseInitialized) {
      const newHolding = {
        id: Date.now().toString(),
        symbol: symbol.toUpperCase(),
        name: name || symbol.toUpperCase(),
        quantity,
        avgPrice,
        purchaseDate: purchaseDate || new Date().toISOString().split('T')[0],
      }
      demoHoldings.push(newHolding)
      return res.status(201).json(newHolding)
    }

    const holdingsRef = db.collection('users').doc(req.user.uid).collection('holdings')

    // Check if holding exists
    const existingQuery = await holdingsRef.where('symbol', '==', symbol.toUpperCase()).get()

    if (!existingQuery.empty) {
      // Update existing holding (average the price)
      const existingDoc = existingQuery.docs[0]
      const existing = existingDoc.data()
      const totalQuantity = existing.quantity + quantity
      const newAvgPrice =
        (existing.quantity * existing.avgPrice + quantity * avgPrice) / totalQuantity

      await existingDoc.ref.update({
        quantity: totalQuantity,
        avgPrice: newAvgPrice,
        updatedAt: new Date().toISOString(),
      })

      res.json({
        id: existingDoc.id,
        symbol: symbol.toUpperCase(),
        name,
        quantity: totalQuantity,
        avgPrice: newAvgPrice,
      })
    } else {
      // Create new holding
      const docRef = await holdingsRef.add({
        symbol: symbol.toUpperCase(),
        name: name || symbol.toUpperCase(),
        quantity,
        avgPrice,
        purchaseDate: purchaseDate || new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })

      res.status(201).json({
        id: docRef.id,
        symbol: symbol.toUpperCase(),
        name,
        quantity,
        avgPrice,
        purchaseDate,
      })
    }
  } catch (error) {
    console.error('Add holding error:', error.message)
    res.status(500).json({ error: 'Failed to add holding' })
  }
})

// Update holding
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { quantity, avgPrice, purchaseDate } = req.body

    // Demo mode
    if (!firebaseInitialized) {
      const index = demoHoldings.findIndex(h => h.id === id)
      if (index === -1) {
        return res.status(404).json({ error: 'Holding not found' })
      }
      if (quantity !== undefined) demoHoldings[index].quantity = quantity
      if (avgPrice !== undefined) demoHoldings[index].avgPrice = avgPrice
      if (purchaseDate !== undefined) demoHoldings[index].purchaseDate = purchaseDate
      return res.json(demoHoldings[index])
    }

    const docRef = db
      .collection('users')
      .doc(req.user.uid)
      .collection('holdings')
      .doc(id)

    const doc = await docRef.get()
    if (!doc.exists) {
      return res.status(404).json({ error: 'Holding not found' })
    }

    const updateData = { updatedAt: new Date().toISOString() }
    if (quantity !== undefined) updateData.quantity = quantity
    if (avgPrice !== undefined) updateData.avgPrice = avgPrice
    if (purchaseDate !== undefined) updateData.purchaseDate = purchaseDate

    await docRef.update(updateData)

    res.json({ id, ...doc.data(), ...updateData })
  } catch (error) {
    console.error('Update holding error:', error.message)
    res.status(500).json({ error: 'Failed to update holding' })
  }
})

// Delete holding
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params

    // Demo mode
    if (!firebaseInitialized) {
      const index = demoHoldings.findIndex(h => h.id === id)
      if (index === -1) {
        return res.status(404).json({ error: 'Holding not found' })
      }
      demoHoldings.splice(index, 1)
      return res.json({ message: 'Holding deleted successfully' })
    }

    const docRef = db
      .collection('users')
      .doc(req.user.uid)
      .collection('holdings')
      .doc(id)

    const doc = await docRef.get()
    if (!doc.exists) {
      return res.status(404).json({ error: 'Holding not found' })
    }

    await docRef.delete()

    res.json({ message: 'Holding deleted successfully' })
  } catch (error) {
    console.error('Delete holding error:', error.message)
    res.status(500).json({ error: 'Failed to delete holding' })
  }
})

// Get transactions history
router.get('/transactions', async (req, res) => {
  try {
    // Demo mode
    if (!firebaseInitialized) {
      return res.json([])
    }

    const transactionsRef = db
      .collection('users')
      .doc(req.user.uid)
      .collection('transactions')
    const snapshot = await transactionsRef.orderBy('date', 'desc').limit(50).get()

    const transactions = []
    snapshot.forEach((doc) => {
      transactions.push({ id: doc.id, ...doc.data() })
    })

    res.json(transactions)
  } catch (error) {
    console.error('Get transactions error:', error.message)
    res.status(500).json({ error: 'Failed to get transactions' })
  }
})

export default router
