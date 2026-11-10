"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import type { Page } from "../types"
import { UserGroupIcon } from "./icons"
import { DisplayOptions } from "./display-options"
import { usePreferences } from "../lib/preferences-context"
import { appSettingsService } from "../services/appSettingsService"

interface ProfileSettingsProps {
  setPage: (page: Page) => void
}

type UnitNameField = "barrio_name" | "stake_name"
type UnitNameSaveStatus = "saving" | "saved" | "error"
type UnitNameSaveMessage = { field: UnitNameField; status: UnitNameSaveStatus } | null

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({ setPage }) => {
  const { fontSize, unitType, setUnitType, loadingUnitType } = usePreferences()
  const [barrioName, setBarrioName] = useState("")
  const [stakeName, setStakeName] = useState("")
  const [loadingUnitNames, setLoadingUnitNames] = useState(true)
  const [unitNameSaveMessage, setUnitNameSaveMessage] = useState<UnitNameSaveMessage>(null)
  const [unitNamesLoadError, setUnitNamesLoadError] = useState<string | null>(null)
  const savedUnitNames = useRef<Record<UnitNameField, string>>({
    barrio_name: "",
    stake_name: "",
  })
  const saveRequestId = useRef(0)

  useEffect(() => {
    const loadUnitNames = async () => {
      try {
        const settings = await appSettingsService.getSettings()
        if (!settings) {
          setUnitNamesLoadError("No se encontró la configuración de la aplicación.")
          return
        }

        const names = {
          barrio_name: settings.barrio_name ?? "",
          stake_name: settings.stake_name ?? "",
        }
        savedUnitNames.current = names
        setBarrioName(names.barrio_name)
        setStakeName(names.stake_name)
      } catch (error) {
        console.error("Failed to load unit names from Supabase:", error)
        setUnitNamesLoadError("No se pudieron cargar los nombres de barrio y estaca.")
      } finally {
        setLoadingUnitNames(false)
      }
    }

    loadUnitNames()
  }, [])

  const handleSaveUnitName = async (field: UnitNameField, name: string) => {
    const value = name.trim()
    if (value === savedUnitNames.current[field]) return

    const requestId = ++saveRequestId.current
    setUnitNameSaveMessage({ field, status: "saving" })
    try {
      await appSettingsService.updateUnitName(field, value)
      savedUnitNames.current[field] = value
      if (requestId === saveRequestId.current) setUnitNameSaveMessage({ field, status: "saved" })
    } catch (error) {
      console.error(`Failed to save ${field} to Supabase:`, error)
      if (requestId === saveRequestId.current) setUnitNameSaveMessage({ field, status: "error" })
    }
  }

  const UNIT_OPTIONS = [
    { value: "barrio" as const, label: "Barrio" },
    { value: "rama" as const, label: "Rama" },
    { value: "estaca" as const, label: "Estaca" },
    { value: "distrito" as const, label: "Distrito" },
  ]

  const getFontSizeClass = () => {
    switch (fontSize) {
      case "xs": return "content-font-xs"
      case "sm": return "content-font-sm"
      case "md": return "content-font-md"
      case "lg": return "content-font-lg"
      case "xl": return "content-font-xl"
      default: return "content-font-md"
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="flex flex-col items-center space-y-6 mb-8">
          <div className="bg-gray-200 dark:bg-gray-700 rounded-full w-24 h-24 flex items-center justify-center">
            <UserGroupIcon className="w-12 h-12 text-gray-600 dark:text-gray-300" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Settings</h1>
        </div>

        <div className="space-y-6 pb-4">
        <DisplayOptions />

        <section className="w-full rounded-2xl bg-white p-6 shadow-lg dark:bg-gray-800">
          <h2 className="text-2xl font-normal text-gray-800 dark:text-white mb-6">Datos de la unidad</h2>

          <div className="space-y-4">
            <label
              htmlFor="settings-barrio-name"
              className="block w-full rounded-2xl border border-gray-300 bg-white px-4 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500 dark:border-gray-600 dark:bg-gray-800"
            >
              <span className={`block text-sm font-semibold text-gray-900 dark:text-white ${getFontSizeClass()}`}>Nombre del barrio</span>
              <input
                id="settings-barrio-name"
                type="text"
                value={barrioName}
                onChange={(event) => {
                  setBarrioName(event.target.value)
                  setUnitNameSaveMessage(null)
                }}
                onBlur={(event) => void handleSaveUnitName("barrio_name", event.target.value)}
                disabled={loadingUnitNames || (unitNameSaveMessage?.field === "barrio_name" && unitNameSaveMessage.status === "saving") || Boolean(unitNamesLoadError)}
                autoComplete="organization"
                className={`mt-0.5 w-full bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400 disabled:opacity-60 dark:text-white ${getFontSizeClass()}`}
              />
            </label>

            <label
              htmlFor="settings-stake-name"
              className="block w-full rounded-2xl border border-gray-300 bg-white px-4 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500 dark:border-gray-600 dark:bg-gray-800"
            >
              <span className={`block text-sm font-semibold text-gray-900 dark:text-white ${getFontSizeClass()}`}>Nombre de la estaca</span>
              <input
                id="settings-stake-name"
                type="text"
                value={stakeName}
                onChange={(event) => {
                  setStakeName(event.target.value)
                  setUnitNameSaveMessage(null)
                }}
                onBlur={(event) => void handleSaveUnitName("stake_name", event.target.value)}
                disabled={loadingUnitNames || (unitNameSaveMessage?.field === "stake_name" && unitNameSaveMessage.status === "saving") || Boolean(unitNamesLoadError)}
                autoComplete="organization"
                className={`mt-0.5 w-full bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400 disabled:opacity-60 dark:text-white ${getFontSizeClass()}`}
              />
            </label>

            {loadingUnitNames && (
              <p className={`text-sm text-gray-500 dark:text-gray-400 ${getFontSizeClass()}`}>Cargando nombres...</p>
            )}
            {unitNamesLoadError && (
              <p role="alert" className={`text-sm text-red-600 dark:text-red-400 ${getFontSizeClass()}`}>{unitNamesLoadError}</p>
            )}
            <div aria-live="polite" className={`min-h-5 text-sm text-gray-500 dark:text-gray-400 ${getFontSizeClass()}`}>
              {unitNameSaveMessage?.status === "saving" && (
                <p>Guardando {unitNameSaveMessage.field === "barrio_name" ? "nombre del barrio" : "nombre de la estaca"}...</p>
              )}
              {unitNameSaveMessage?.status === "saved" && (
                <p>{unitNameSaveMessage.field === "barrio_name" ? "Nombre del barrio" : "Nombre de la estaca"} guardado.</p>
              )}
              {unitNameSaveMessage?.status === "error" && (
                <p role="alert" className="text-red-600 dark:text-red-400">
                  No se pudo guardar el {unitNameSaveMessage.field === "barrio_name" ? "nombre del barrio" : "nombre de la estaca"}. Sal del campo para reintentar.
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="w-full">
          <h2 className="text-2xl font-normal text-gray-800 dark:text-white mb-6">Tipo de unidad</h2>
          {loadingUnitType ? (
            <p className={`text-sm text-gray-500 ${getFontSizeClass()}`}>Cargando...</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {UNIT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setUnitType(option.value)}
                  className={`p-3 rounded-xl border-2 transition-all ${getFontSizeClass()} ${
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
        </div>
      </div>

      <div className="shrink-0 border-t border-gray-200 bg-gray-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] dark:border-gray-700 dark:bg-gray-900">
        <button
          onClick={() => setPage("agenda")}
          className="w-full bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform text-lg font-medium"
          >
            Ir a Agenda
        </button>
      </div>
    </div>
  )
}
