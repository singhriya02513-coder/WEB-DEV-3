import { useEffect, useState } from 'react'
import { api, getToken, setToken } from '../lib/api.js'
import { AuthContext } from './auth-context.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setTokenState] = useState(() => getToken())
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return

    let active = true
    api('/auth/me')
      .then((data) => {
        if (active) setUser(data.user)
      })
      .catch(() => {
        if (!active) return
        setToken(null)
        setTokenState(null)
        setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function login(email, password) {
    const data = await api('/auth/login', { method: 'POST', auth: false, body: { email, password } })
    setToken(data.token)
    setTokenState(data.token)
    setUser(data.user)
    return data.user
  }

  async function register(name, email, password) {
    const data = await api('/auth/register', { method: 'POST', auth: false, body: { name, email, password } })
    setToken(data.token)
    setTokenState(data.token)
    setUser(data.user)
    return data.user
  }

  function logout() {
    setToken(null)
    setTokenState(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}
