import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthContext } from '../context/AuthContext'

export function useAuth() {
  const { user, profile, loading, isAdmin } = useAuthContext()
  const [authError, setAuthError] = useState(null)

  async function login(email, password) {
    setAuthError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError(error.message)
    return !error
  }

  async function logout() {
    await supabase.auth.signOut()
  }

  return { user, profile, loading, isAdmin, authError, login, logout }
}
