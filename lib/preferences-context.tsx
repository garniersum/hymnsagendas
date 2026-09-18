"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, type ReactNode } from "react"

export type FontSize = "xs" | "sm" | "md" | "lg" | "xl"
export type Theme = "light" | "dark"

interface PreferencesContextType {
  fontSize: FontSize
  setFontSize: (size: FontSize) => void
  theme: Theme
  setTheme: (theme: Theme) => void
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined)

export const PreferencesProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [fontSize, setFontSizeState] = useState<FontSize>("md")
  const [theme, setThemeState] = useState<Theme>("light")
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

  return (
    <PreferencesContext.Provider value={{ fontSize, setFontSize, theme, setTheme }}>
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
      setTheme: () => {}
    }
  }
  return context
}
