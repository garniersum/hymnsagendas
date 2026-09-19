"use client"

import type React from "react"
import { usePreferences, type FontSize, type Theme } from "../lib/preferences-context"

const FONT_SIZES: { value: FontSize; label: string; size: string }[] = [
  { value: "xs", label: "A", size: "text-xs" },
  { value: "sm", label: "A", size: "text-sm" },
  { value: "md", label: "A", size: "text-base" },
  { value: "lg", label: "A", size: "text-lg" },
  { value: "xl", label: "A", size: "text-xl" },
]

export const DisplayOptions: React.FC = () => {
  const { fontSize, setFontSize, theme, setTheme } = usePreferences()

  const handleFontSizeChange = (direction: "decrease" | "increase") => {
    const currentIndex = FONT_SIZES.findIndex((size) => size.value === fontSize)
    let newIndex = currentIndex

    if (direction === "decrease" && currentIndex > 0) {
      newIndex = currentIndex - 1
    } else if (direction === "increase" && currentIndex < FONT_SIZES.length - 1) {
      newIndex = currentIndex + 1
    }

    if (newIndex !== currentIndex) {
      setFontSize(FONT_SIZES[newIndex].value)
    }
  }

  const getCurrentFontSizeIndex = () => {
    return FONT_SIZES.findIndex((size) => size.value === fontSize)
  }

  const canDecrease = getCurrentFontSizeIndex() > 0
  const canIncrease = getCurrentFontSizeIndex() < FONT_SIZES.length - 1

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
      <h2 className="text-2xl font-normal text-gray-800 dark:text-white mb-6">Opciones de visualización</h2>
      
      <div className="grid grid-cols-2 gap-6">
        <div className="flex flex-col items-center gap-3">
          <p className="text-base text-gray-600 dark:text-gray-300">Tamaño de fuente</p>
          <div className="flex gap-4">
            <button
              onClick={() => handleFontSizeChange("decrease")}
              disabled={!canDecrease}
              className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all ${
                canDecrease
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                  : "border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed"
              }`}
              aria-label="Reducir tamaño de fuente"
            >
              <span className="text-xs font-bold">A</span>
            </button>
            <button
              onClick={() => handleFontSizeChange("increase")}
              disabled={!canIncrease}
              className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all ${
                canIncrease
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                  : "border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed"
              }`}
              aria-label="Aumentar tamaño de fuente"
            >
              <span className="text-xl font-bold">A</span>
            </button>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Actual: {FONT_SIZES[getCurrentFontSizeIndex()].value.toUpperCase()}
          </p>
        </div>

        <div className="flex flex-col items-center gap-3">
          <p className="text-base text-gray-600 dark:text-gray-300">Tema</p>
          <div className="flex gap-4">
            <button
              onClick={() => setTheme("light")}
              className={`w-12 h-12 rounded-lg flex items-center justify-center border-2 transition-all ${
                theme === "light"
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                  : "border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500"
              }`}
              aria-label="Tema claro"
            >
              <div className="w-6 h-6 bg-white border border-gray-300 rounded flex items-center justify-center">
                <div className="w-4 h-0.5 bg-gray-400 rounded" />
              </div>
            </button>
            <button
              onClick={() => setTheme("dark")}
              className={`w-12 h-12 rounded-lg flex items-center justify-center border-2 transition-all ${
                theme === "dark"
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                  : "border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 hover:border-gray-400 dark:hover:border-gray-500"
              }`}
              aria-label="Tema oscuro"
            >
              <div className="w-6 h-6 bg-gray-900 border border-gray-700 rounded flex items-center justify-center">
                <div className="w-4 h-0.5 bg-gray-500 rounded" />
              </div>
            </button>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Actual: {theme === "light" ? "Claro" : "Oscuro"}
          </p>
        </div>
      </div>
    </div>
  )
}
