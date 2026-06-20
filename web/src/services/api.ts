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

export default api
