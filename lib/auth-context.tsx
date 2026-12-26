"use client"

import type React from "react"
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import type { User } from "@supabase/supabase-js"
import { supabase } from "./supabase"

interface AuthContextValue {
  user: User | null
  loading: boolean
  sessionError: string | null
  isCatalogAdmin: boolean
  refreshCatalogAdmin: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [isCatalogAdmin, setIsCatalogAdmin] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let active = true
    const timeoutId = window.setTimeout(() => {
      if (!active) return
      console.error("Timed out while loading the Supabase session.")
      setSessionError("La confirmación de sesión está tardando demasiado. Solicita un enlace nuevo y ábrelo en el mismo navegador donde lo pediste.")
      setLoading(false)
    }, 10000)

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      window.clearTimeout(timeoutId)
      setSessionError(null)
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => {
      active = false
      window.clearTimeout(timeoutId)
      subscription.unsubscribe()
    }
  }, [])

  const refreshCatalogAdmin = useCallback(async () => {
    if (!supabase || !user) {
      setIsCatalogAdmin(false)
      return
    }

    const { data, error } = await supabase.rpc("is_catalog_admin")
    if (error) {
      console.error("Failed to check catalog administrator access:", error)
      setIsCatalogAdmin(false)
      return
    }
    setIsCatalogAdmin(Boolean(data))
  }, [user])

  useEffect(() => {
    void refreshCatalogAdmin()
  }, [refreshCatalogAdmin])

  const signOut = async () => {
    if (!supabase) throw new Error("Supabase is not configured.")
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  return (
    <AuthContext.Provider value={{ user, loading, sessionError, isCatalogAdmin, refreshCatalogAdmin, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within AuthProvider.")
  return context
}
