import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach Bearer token from persisted auth store
api.interceptors.request.use((config) => {
  try {
    const stored = localStorage.getItem('ridepool-auth')
    if (stored) {
      const token = JSON.parse(stored)?.state?.token
      if (token) config.headers.Authorization = `Bearer ${token}`
    }
  } catch {}
  return config
})

// On token expiry/invalidation, clear the stale session so the user
// is routed back to login instead of seeing repeated 401 errors.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ridepool-auth')
      if (window.location.pathname !== '/auth/login') {
        window.location.href = '/auth/login'
      }
    }
    return Promise.reject(error)
  },
)

export default api
