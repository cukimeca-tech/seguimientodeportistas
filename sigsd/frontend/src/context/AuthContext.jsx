import { createContext, useContext, useState, useEffect } from 'react'
import api from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sigsd_user')) } catch { return null }
  })
  const [athlete, setAthlete] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sigsd_athlete')) } catch { return null }
  })
  const [loading, setLoading] = useState(false)

  const login = async (email, password) => {
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', { email, password })
      localStorage.setItem('sigsd_token', data.token)
      localStorage.setItem('sigsd_user', JSON.stringify(data.user))
      if (data.athlete) localStorage.setItem('sigsd_athlete', JSON.stringify(data.athlete))
      setUser(data.user)
      setAthlete(data.athlete)
      return data
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('sigsd_token')
    localStorage.removeItem('sigsd_user')
    localStorage.removeItem('sigsd_athlete')
    setUser(null)
    setAthlete(null)
  }

  return (
    <AuthContext.Provider value={{ user, athlete, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
