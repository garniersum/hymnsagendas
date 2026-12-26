"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { appSettingsService } from "../services/appSettingsService"
import { useAuth } from "./auth-context"

export type FontSize = "xs" | "sm" | "md" | "lg" | "xl"
export type Theme = "light" | "dark"
export type UnitType = "barrio" | "rama" | "estaca" | "distrito"

interface PreferencesContextType {
  fontSize: FontSize
  setFontSize: (size: FontSize) => void
  theme: Theme
  setTheme: (theme: Theme) => void
  unitType: UnitType
  setUnitType: (type: UnitType) => void
  loadingUnitType: boolean
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined)

export const PreferencesProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, loading: loadingAuth } = useAuth()
  const [fontSize, setFontSizeState] = useState<FontSize>("md")
  const [theme, setThemeState] = useState<Theme>("light")
  const [unitType, setUnitTypeState] = useState<UnitType>("barrio")
  const [loadingUnitType, setLoadingUnitType] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const savedFontSize = localStorage.getItem("fontSize") as FontSize
    const savedTheme = localStorage.getItem("theme") as Theme

    if (savedFontSize) setFontSizeState(savedFontSize)
    if (savedTheme) {
      setThemeState(savedTheme)
      if (savedTheme === "dark") {
        document.documentElement.classList.add("dark")
      }
    }

  }, [])

  useEffect(() => {
    if (loadingAuth) return
    if (!user) {
      setUnitTypeState("barrio")
      setLoadingUnitType(false)
      return
    }

    setLoadingUnitType(true)
    const loadUnitType = async () => {
      try {
        const settings = await appSettingsService.getSettings()
        if (settings) {
          setUnitTypeState(settings.default_unit_type)
        }
      } catch (error) {
        console.error("Failed to load unit type from Supabase:", error)
      } finally {
        setLoadingUnitType(false)
      }
    }
    void loadUnitType()
  }, [loadingAuth, user])

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("fontSize", fontSize)
    }
  }, [fontSize, mounted])

  useEffect(() => {
    if (mounted) {
      localStorage.setItem("theme", theme)
      if (theme === "dark") {
        document.documentElement.classList.add("dark")
      } else {
        document.documentElement.classList.remove("dark")
      }
    }
  }, [theme, mounted])

  const setFontSize = (size: FontSize) => {
    setFontSizeState(size)
  }

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
  }

  const setUnitType = async (type: UnitType) => {
    setUnitTypeState(type)
    try {
      await appSettingsService.updateUnitType(type)
    } catch (error) {
      console.error("Failed to update unit type in Supabase:", error)
    }
  }

  return (
    <PreferencesContext.Provider value={{ fontSize, setFontSize, theme, setTheme, unitType, setUnitType, loadingUnitType }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export const usePreferences = () => {
  const context = useContext(PreferencesContext)
  if (context === undefined) {
    return {
      fontSize: "md" as FontSize,
      setFontSize: () => {},
      theme: "light" as Theme,
      setTheme: () => {},
      unitType: "barrio" as UnitType,
      setUnitType: () => {},
      loadingUnitType: true
    }
  }
  return context
}
