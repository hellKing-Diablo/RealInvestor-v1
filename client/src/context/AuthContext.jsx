import { createContext, useContext, useState, useEffect } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { auth, db } from '../config/firebase'

const AuthContext = createContext()

// Check if Firebase is configured with real credentials
const isFirebaseConfigured = () => {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY
  return apiKey && !apiKey.includes('your_')
}

// Demo user for when Firebase is not configured
const DEMO_USER = {
  uid: 'demo-user',
  email: 'demo@realinvestor.com',
  displayName: 'Demo Investor',
}

const DEMO_PROFILE = {
  email: 'demo@realinvestor.com',
  displayName: 'Demo Investor',
  riskAppetite: 'moderate',
  financialGoals: ['Retirement', 'Wealth Building'],
  createdAt: new Date().toISOString(),
}

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isDemoMode, setIsDemoMode] = useState(false)

  async function signup(email, password, displayName) {
    if (isDemoMode) {
      setUser({ ...DEMO_USER, email, displayName })
      setUserProfile({ ...DEMO_PROFILE, email, displayName })
      return { user: { ...DEMO_USER, email, displayName } }
    }

    const result = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(result.user, { displayName })

    await setDoc(doc(db, 'users', result.user.uid), {
      email,
      displayName,
      riskAppetite: 'moderate',
      financialGoals: [],
      createdAt: new Date().toISOString(),
    })

    return result
  }

  async function login(email, password) {
    if (isDemoMode) {
      setUser(DEMO_USER)
      setUserProfile(DEMO_PROFILE)
      return { user: DEMO_USER }
    }

    return signInWithEmailAndPassword(auth, email, password)
  }

  async function loginWithGoogle() {
    if (isDemoMode) {
      setUser(DEMO_USER)
      setUserProfile(DEMO_PROFILE)
      return { user: DEMO_USER }
    }

    const provider = new GoogleAuthProvider()
    const result = await signInWithPopup(auth, provider)

    const userDoc = await getDoc(doc(db, 'users', result.user.uid))
    if (!userDoc.exists()) {
      await setDoc(doc(db, 'users', result.user.uid), {
        email: result.user.email,
        displayName: result.user.displayName,
        riskAppetite: 'moderate',
        financialGoals: [],
        createdAt: new Date().toISOString(),
      })
    }

    return result
  }

  function loginAsDemo() {
    setUser(DEMO_USER)
    setUserProfile(DEMO_PROFILE)
  }

  async function logout() {
    if (isDemoMode) {
      setUser(null)
      setUserProfile(null)
      return
    }

    return signOut(auth)
  }

  async function fetchUserProfile(uid) {
    if (isDemoMode) {
      setUserProfile(DEMO_PROFILE)
      return
    }

    try {
      const userDoc = await getDoc(doc(db, 'users', uid))
      if (userDoc.exists()) {
        setUserProfile(userDoc.data())
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }

  async function updateUserProfile(data) {
    if (isDemoMode) {
      setUserProfile(prev => ({ ...prev, ...data }))
      return
    }

    if (user) {
      await setDoc(doc(db, 'users', user.uid), data, { merge: true })
      setUserProfile(prev => ({ ...prev, ...data }))
    }
  }

  useEffect(() => {
    // Check if Firebase is configured
    if (!isFirebaseConfigured()) {
      console.log('Firebase not configured - running in demo mode')
      setIsDemoMode(true)
      setUser(DEMO_USER)
      setUserProfile(DEMO_PROFILE)
      setLoading(false)
      return
    }

    // Firebase is configured - use normal auth
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser)
      if (currentUser) {
        await fetchUserProfile(currentUser.uid)
      } else {
        setUserProfile(null)
      }
      setLoading(false)
    })

    return unsubscribe
  }, [])

  const value = {
    user,
    userProfile,
    isDemoMode,
    signup,
    login,
    loginWithGoogle,
    loginAsDemo,
    logout,
    updateUserProfile,
  }

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  )
}
