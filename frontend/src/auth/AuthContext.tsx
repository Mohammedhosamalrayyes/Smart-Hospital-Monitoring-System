import { createContext } from 'react'
import type { AuthState, LoginCredentials } from './authTypes'

export type AuthContextValue = AuthState & {
  login: (credentials: LoginCredentials) => Promise<void>
  logout: () => Promise<void>
}

export const initialAuthState: AuthState = {
  status: 'loading',
  user: null,
  firebaseUser: null,
  error: null,
}

export const AuthContext = createContext<AuthContextValue | null>(null)
