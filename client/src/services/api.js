import axios from 'axios'
import { auth } from '../config/firebase'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

api.interceptors.request.use(async (config) => {
  const user = auth.currentUser
  if (user) {
    const token = await user.getIdToken()
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      auth.signOut()
    }
    return Promise.reject(error)
  }
)

export const marketService = {
  searchStocks: (query) => api.get(`/market/search?q=${query}`),
  getQuote: (symbol) => api.get(`/market/quote/${symbol}`),
  getHistory: (symbol, interval = 'daily') =>
    api.get(`/market/history/${symbol}?interval=${interval}`),
  getMultipleQuotes: (symbols) =>
    api.get(`/market/quotes?symbols=${symbols.join(',')}`),
}

export const portfolioService = {
  getPortfolio: () => api.get('/portfolio'),
  addHolding: (data) => api.post('/portfolio', data),
  updateHolding: (id, data) => api.put(`/portfolio/${id}`, data),
  deleteHolding: (id) => api.delete(`/portfolio/${id}`),
  getTransactions: () => api.get('/portfolio/transactions'),
}

export const advisorService = {
  chat: (message, context) => api.post('/advisor/chat', { message, context }),
  getAdvice: (type) => api.get(`/advisor/advice/${type}`),
}

export const taxService = {
  calculate: (holdings) => api.post('/tax/calculate', { holdings }),
  getSummary: (year) => api.get(`/tax/summary/${year}`),
}

export const cryptoService = {
  getTopCryptos: (limit = 20) => api.get(`/crypto/top?limit=${limit}`),
  getGlobalStats: () => api.get('/crypto/global'),
  searchCrypto: (query) => api.get(`/crypto/search?q=${query}`),
  getCryptoPrice: (coinId) => api.get(`/crypto/price/${coinId}`),
  getCryptoHistory: (coinId, days = 30) => api.get(`/crypto/history/${coinId}?days=${days}`),
}

export default api
