import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthContext, initialAuthState } from './AuthContext'
import {
  buildAuthUser,
  loginWithEmailPassword,
  logout as firebaseLogout,
  subscribeToAuthChanges,
} from './authService'
import { normalizeAuthError } from './authErrors'
import type { AuthState, LoginCredentials } from './authTypes'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(initialAuthState)
  const subscriptionReady = useRef(false)

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((firebaseUser) => {
      subscriptionReady.current = true

      if (!firebaseUser) {
        setState({
          status: 'unauthenticated',
          user: null,
          firebaseUser: null,
          error: null,
        })
        return
      }

      void buildAuthUser(firebaseUser)
        .then((authUser) => {
          setState({
            status: authUser.active ? 'authenticated' : 'inactive',
            user: authUser,
            firebaseUser,
            error: null,
          })
        })
        .catch((error: unknown) => {
          setState({
            status: 'error',
            user: null,
            firebaseUser,
            error: normalizeAuthError(error),
          })
        })
    })

    return unsubscribe
  }, [])

  const login = useCallback(async ({ email, password }: LoginCredentials) => {
    setState((current) => ({
      ...current,
      status: subscriptionReady.current ? current.status : 'loading',
      error: null,
    }))

    try {
      const credential = await loginWithEmailPassword(email, password)
      const authUser = await buildAuthUser(credential.user)
      setState({
        status: authUser.active ? 'authenticated' : 'inactive',
        user: authUser,
        firebaseUser: credential.user,
        error: null,
      })
    } catch (error) {
      setState({
        status: 'unauthenticated',
        user: null,
        firebaseUser: null,
        error: normalizeAuthError(error),
      })
      throw error
    }
  }, [])

  const logout = useCallback(async () => {
    await firebaseLogout()
    setState({
      status: 'unauthenticated',
      user: null,
      firebaseUser: null,
      error: null,
    })
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      login,
      logout,
    }),
    [login, logout, state],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
