import { auth, firebaseInitialized } from '../index.js'

export async function authMiddleware(req, res, next) {
  // Demo mode - allow all requests with a mock user
  if (!firebaseInitialized) {
    req.user = { uid: 'demo-user', email: 'demo@example.com' }
    return next()
  }

  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  const token = authHeader.split(' ')[1]

  try {
    const decodedToken = await auth.verifyIdToken(token)
    req.user = decodedToken
    next()
  } catch (error) {
    console.error('Auth error:', error.message)
    return res.status(401).json({ error: 'Invalid token' })
  }
}

export function optionalAuth(req, res, next) {
  // Demo mode
  if (!firebaseInitialized) {
    req.user = { uid: 'demo-user', email: 'demo@example.com' }
    return next()
  }

  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next()
  }

  const token = authHeader.split(' ')[1]

  auth
    .verifyIdToken(token)
    .then((decodedToken) => {
      req.user = decodedToken
      next()
    })
    .catch(() => {
      next()
    })
}
