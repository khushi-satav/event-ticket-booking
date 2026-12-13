import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { ApiError, TOKEN_STORAGE_KEY, api } from '../api/client'
import type { AuthState, User } from '../types'

interface AuthContextValue extends AuthState {
  isLoading: boolean
  login: (token: string, user: User) => void
  logout: () => void
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function readInitialToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(readInitialToken)
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(readInitialToken()))

  const login = useCallback((nextToken: string, nextUser: User) => {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken)
    } catch {
      // Ignore storage errors when localStorage is unavailable
    }
    setToken(nextToken)
    setUser(nextUser)
    setIsLoading(false)
  }, [])

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    } catch {
      // Ignore storage errors when localStorage is unavailable
    }
    setToken(null)
    setUser(null)
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (!token || user) {
      return
    }

    let cancelled = false

    api
      .get<{ user: User }>('/api/auth/me')
      .then((data) => {
        if (!cancelled) {
          setUser(data.user)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          logout()
        } else {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [token, user, logout])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token),
        isLoading,
        login,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
