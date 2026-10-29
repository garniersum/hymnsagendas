"use client"

import type React from "react"
import type { Page } from "../types"
import { UserGroupIcon } from "./icons"
import { DisplayOptions } from "./display-options"
import { usePreferences } from "../lib/preferences-context"

interface ProfileSettingsProps {
  setPage: (page: Page) => void
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({ setPage }) => {
  const { unitType, setUnitType, loadingUnitType } = usePreferences()

  const UNIT_OPTIONS = [
    { value: "barrio" as const, label: "Barrio" },
    { value: "rama" as const, label: "Rama" },
    { value: "estaca" as const, label: "Estaca" },
    { value: "distrito" as const, label: "Distrito" },
  ]

  return (
    <div className="flex flex-col h-full overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900">
      <div className="flex flex-col items-center space-y-6 mb-8">
        <div className="bg-gray-200 dark:bg-gray-700 rounded-full w-24 h-24 flex items-center justify-center">
          <UserGroupIcon className="w-12 h-12 text-gray-600 dark:text-gray-300" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Settings</h1>
      </div>

      <div className="space-y-6 pb-8">
        <DisplayOptions />

        <div className="w-full">
          <label className="block text-sm font-semibold text-gray-900 dark:text-white mb-2">
            Tipo de unidad
          </label>
          {loadingUnitType ? (
            <p className="text-sm text-gray-500">Cargando...</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {UNIT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setUnitType(option.value)}
                  className={`p-3 rounded-xl border-2 transition-all ${
                    unitType === option.value
                      ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                      : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-full pt-4">
          <button
            onClick={() => setPage("agenda")}
            className="w-full bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform text-lg font-medium"
          >
            Ir a Agenda
          </button>
        </div>
      </div>
    </div>
  )
}
