import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

let db = null
let auth = null
let firebaseInitialized = false

// Initialize Firebase Admin only if valid credentials are provided
async function initFirebase() {
  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_PRIVATE_KEY

  // Check if credentials are real (not placeholders)
  if (
    projectId &&
    clientEmail &&
    privateKey &&
    !projectId.includes('your_') &&
    !clientEmail.includes('your_') &&
    !privateKey.includes('your_')
  ) {
    try {
      const { initializeApp, cert } = await import('firebase-admin/app')
      const { getFirestore } = await import('firebase-admin/firestore')
      const { getAuth } = await import('firebase-admin/auth')

      initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey: privateKey.replace(/\\n/g, '\n'),
        }),
      })

      db = getFirestore()
      auth = getAuth()
      firebaseInitialized = true
      console.log('Firebase initialized successfully')
    } catch (error) {
      console.warn('Firebase initialization failed:', error.message)
      console.warn('Running in demo mode without Firebase.')
    }
  } else {
    console.warn('Firebase credentials not configured. Running in demo mode.')
  }
}

await initFirebase()

export { db, auth, firebaseInitialized }

import marketRoutes from './routes/market.js'
import portfolioRoutes from './routes/portfolio.js'
import advisorRoutes from './routes/advisor.js'
import taxRoutes from './routes/tax.js'
import cryptoRoutes from './routes/crypto.js'

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Routes
app.use('/api/market', marketRoutes)
app.use('/api/portfolio', portfolioRoutes)
app.use('/api/advisor', advisorRoutes)
app.use('/api/tax', taxRoutes)
app.use('/api/crypto', cryptoRoutes)

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ error: 'Something went wrong!' })
})

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
