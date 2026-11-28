// api/client.js
// One axios instance for the whole app.
// - Adds "Authorization: Bearer <token>" to every request automatically.
// - If the server answers 401 (token expired/invalid), logs the user out.

import axios from 'axios'

const TOKEN_KEY = 'sms_token'

// Wrapped in try/catch because storage can be blocked (private mode, etc.)
export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* ignore */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
  },
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api', // Vite proxies /api to the backend
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// AuthContext registers what to do when the session is no longer valid
let handleUnauthorized = null
export const setUnauthorizedHandler = (fn) => {
  handleUnauthorized = fn
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginCall = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginCall && handleUnauthorized) {
      handleUnauthorized()
    }
    return Promise.reject(error)
  },
)

// Turns any axios error into a sentence we can show the user
export const getErrorMessage = (error) => {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.'
  if (error?.request && !error?.response) return 'Cannot reach the server. Is the backend running on port 5000?'
  if (error?.response?.status >= 500) return 'The server had a problem. Please try again.'
  return error?.message || 'Something went wrong'
}

export default api
