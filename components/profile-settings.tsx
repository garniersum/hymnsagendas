"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import type { Leader, Page } from "../types"
import { UserGroupIcon } from "./icons"
import { DisplayOptions } from "./display-options"
import { usePreferences } from "../lib/preferences-context"
import { appSettingsService } from "../services/appSettingsService"
import { leaderService, type UnitLeaderRole } from "../services/leaderService"
import { useAuth } from "../lib/auth-context"

interface ProfileSettingsProps {
  setPage: (page: Page) => void
}

type UnitSettingsField = "unit_name" | "stake_name" | UnitLeaderRole
type UnitSettingsSaveStatus = "saving" | "saved" | "error"
type UnitSettingsSaveMessage = { field: UnitSettingsField; status: UnitSettingsSaveStatus } | null

const INITIAL_UNIT_DATA: Record<UnitSettingsField, string> = {
  unit_name: "",
  stake_name: "",
  unit_presiding: "",
  unit_first_counsellor: "",
  unit_second_counsellor: "",
  stake_president: "",
  stake_first_counsellor: "",
  stake_second_counsellor: "",
}

const UNIT_LEADER_SCOPES: Record<UnitLeaderRole, "unit" | "stake"> = {
  unit_presiding: "unit",
  unit_first_counsellor: "unit",
  unit_second_counsellor: "unit",
  stake_president: "stake",
  stake_first_counsellor: "stake",
  stake_second_counsellor: "stake",
}

const getLocalDate = () => {
  const date = new Date()
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({ setPage }) => {
  const { fontSize, unitType, setUnitType, loadingUnitType } = usePreferences()
  const { user, signOut } = useAuth()
  const [unitData, setUnitData] = useState(INITIAL_UNIT_DATA)
  const [activeLeaders, setActiveLeaders] = useState<Partial<Record<UnitLeaderRole, Leader>>>({})
  const [loadingUnitData, setLoadingUnitData] = useState(true)
  const [unitDataSaveMessage, setUnitDataSaveMessage] = useState<UnitSettingsSaveMessage>(null)
  const [unitDataLoadError, setUnitDataLoadError] = useState<string | null>(null)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const [leaderToReplace, setLeaderToReplace] = useState<UnitLeaderRole | null>(null)
  const [replacementName, setReplacementName] = useState("")
  const [replacementDate, setReplacementDate] = useState(() => getLocalDate())
  const [replacementError, setReplacementError] = useState<string | null>(null)
  const [replacementSaving, setReplacementSaving] = useState(false)
  const savedUnitData = useRef(INITIAL_UNIT_DATA)
  const saveRequestId = useRef(0)

  useEffect(() => {
    let active = true
    const loadUnitData = async () => {
      try {
        const [settings, leaders] = await Promise.all([
          appSettingsService.getSettings(),
          leaderService.getLeaders(),
        ])
        if (!settings) {
          if (active) setUnitDataLoadError("No se encontró la configuración de la cuenta.")
          return
        }

        const data = {
          ...INITIAL_UNIT_DATA,
          unit_name: settings.barrio_name ?? "",
          stake_name: settings.stake_name ?? "",
        }
        const leadersByRole: Partial<Record<UnitLeaderRole, Leader>> = {}
        for (const leader of leaders) {
          if (leader.role && leader.role in data) {
            const role = leader.role as UnitLeaderRole
            data[role] = leader.name
            leadersByRole[role] = leader
          }
        }
        if (active) {
          savedUnitData.current = data
          setUnitData(data)
          setActiveLeaders(leadersByRole)
        }
      } catch (error) {
        console.error("Failed to load unit settings from Supabase:", error)
        if (active) setUnitDataLoadError("No se pudieron cargar los datos de la unidad.")
      } finally {
        if (active) setLoadingUnitData(false)
      }
    }

    void loadUnitData()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!leaderToReplace) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !replacementSaving) setLeaderToReplace(null)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [leaderToReplace, replacementSaving])

  const handleSaveUnitData = async (field: UnitSettingsField, valueToSave: string) => {
    const value = valueToSave.trim()
    if (value === savedUnitData.current[field]) return

    const requestId = ++saveRequestId.current
    setUnitDataSaveMessage({ field, status: "saving" })
    try {
      if (field === "unit_name") {
        await appSettingsService.updateUnitName("barrio_name", value)
      } else if (field === "stake_name") {
        await appSettingsService.updateUnitName("stake_name", value)
      } else {
        const savedLeader = activeLeaders[field]
          ? await leaderService.renameActiveUnitLeader(UNIT_LEADER_SCOPES[field], field, value)
          : await leaderService.saveUnitLeader(UNIT_LEADER_SCOPES[field], field, value)
        if (savedLeader) {
          setActiveLeaders((current) => ({ ...current, [field]: savedLeader }))
        }
      }
      savedUnitData.current[field] = value
      if (requestId === saveRequestId.current) setUnitDataSaveMessage({ field, status: "saved" })
    } catch (error) {
      console.error(`Failed to save ${field} to Supabase:`, error)
      if (requestId === saveRequestId.current) setUnitDataSaveMessage({ field, status: "error" })
    }
  }

  const handleReplaceUnitLeader = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!leaderToReplace || !replacementName.trim()) {
      setReplacementError("Escribe el nombre de la persona que asumirá el puesto.")
      return
    }

    setReplacementSaving(true)
    setReplacementError(null)
    try {
      const replacement = await leaderService.replaceUnitLeader(
        UNIT_LEADER_SCOPES[leaderToReplace],
        leaderToReplace,
        replacementName,
        replacementDate,
      )
      setActiveLeaders((current) => ({ ...current, [leaderToReplace]: replacement }))
      setUnitData((current) => ({ ...current, [leaderToReplace]: replacement.name }))
      savedUnitData.current[leaderToReplace] = replacement.name
      setUnitDataSaveMessage({ field: leaderToReplace, status: "saved" })
      setLeaderToReplace(null)
      setReplacementName("")
      setReplacementDate(getLocalDate())
    } catch (error) {
      console.error("Failed to relieve and replace unit leader:", error)
      setReplacementError("No se pudo completar el relevo. El puesto y su historial no se modificaron.")
    } finally {
      setReplacementSaving(false)
    }
  }

  const openLeaderReplacement = (role: UnitLeaderRole) => {
    setLeaderToReplace(role)
    setReplacementName("")
    setReplacementDate(getLocalDate())
    setReplacementError(null)
  }

  const getUnitLeaderLabel = (role: UnitLeaderRole) => {
    if (role === "unit_presiding") return unitType === "barrio" ? "Obispo" : "Presidente"
    if (role === "unit_first_counsellor") return "Primer consejero"
    if (role === "unit_second_counsellor") return "Segundo consejero"
    if (role === "stake_president") return "Presidente de estaca"
    if (role === "stake_first_counsellor") return "Primer consejero de estaca"
    return "Segundo consejero de estaca"
  }

  const getFieldLabel = (field: UnitSettingsField) => {
    if (field === "unit_name") {
      if (unitType === "rama") return "Nombre de la rama"
      if (unitType === "distrito") return "Nombre del distrito"
      return "Nombre del barrio"
    }
    if (field === "stake_name") return "Nombre de la estaca"
    return getUnitLeaderLabel(field)
  }

  const renderUnitDataField = (field: UnitSettingsField) => {
    const role = field === "unit_name" || field === "stake_name" ? null : field
    const activeLeader = role ? activeLeaders[role] : null

    return (
      <div key={field} className="space-y-2">
        <label
          htmlFor={`settings-${field}`}
          className="block w-full rounded-2xl border border-gray-300 bg-white px-4 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500 dark:border-gray-600 dark:bg-gray-800"
        >
          <span className={`block text-sm font-semibold text-gray-900 dark:text-white ${getFontSizeClass()}`}>{getFieldLabel(field)}</span>
          <input
            id={`settings-${field}`}
            type="text"
            value={unitData[field]}
            onChange={(event) => {
              setUnitData((current) => ({ ...current, [field]: event.target.value }))
              setUnitDataSaveMessage(null)
            }}
            onBlur={(event) => void handleSaveUnitData(field, event.target.value)}
            disabled={loadingUnitData || (unitDataSaveMessage?.field === field && unitDataSaveMessage.status === "saving") || Boolean(unitDataLoadError)}
            autoComplete={field === "unit_name" || field === "stake_name" ? "organization" : "name"}
            placeholder={role && !activeLeader ? "Escribe el nombre para agregarlo" : undefined}
            className={`mt-0.5 w-full bg-transparent text-base text-gray-900 outline-none placeholder:text-gray-400 disabled:opacity-60 dark:text-white ${getFontSizeClass()}`}
          />
        </label>
        {role && activeLeader && (
          <button
            type="button"
            onClick={() => openLeaderReplacement(role)}
            disabled={loadingUnitData || Boolean(unitDataLoadError)}
            className="rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Relevar
          </button>
        )}
      </div>
    )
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
          {user?.email && <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>}
          <button
            type="button"
            onClick={async () => {
              setSignOutError(null)
              try {
                await signOut()
              } catch (error) {
                console.error("Failed to sign out:", error)
                setSignOutError("No se pudo cerrar la sesión.")
              }
            }}
            className="rounded-full border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Cerrar sesión
          </button>
          {signOutError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{signOutError}</p>}
        </div>

        <div className="space-y-6 pb-4">
        <DisplayOptions />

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

        {(loadingUnitData || loadingUnitType) && (
          <p className={`text-sm text-gray-500 dark:text-gray-400 ${getFontSizeClass()}`}>Cargando datos de la unidad...</p>
        )}
        {unitDataLoadError && (
          <p role="alert" className={`text-sm text-red-600 dark:text-red-400 ${getFontSizeClass()}`}>{unitDataLoadError}</p>
        )}

        {!loadingUnitData && !loadingUnitType && !unitDataLoadError && (
          <>
            {unitType !== "estaca" && (
              <section className="w-full rounded-2xl bg-white p-6 shadow-lg dark:bg-gray-800">
                <h2 className="mb-6 text-2xl font-normal text-gray-800 dark:text-white">Datos de la unidad</h2>
                <div className="space-y-4">
                  {renderUnitDataField("unit_name")}
                  {renderUnitDataField("unit_presiding")}
                  {renderUnitDataField("unit_first_counsellor")}
                  {renderUnitDataField("unit_second_counsellor")}
                </div>
              </section>
            )}

            <section className="w-full rounded-2xl bg-white p-6 shadow-lg dark:bg-gray-800">
              <h2 className="mb-6 text-2xl font-normal text-gray-800 dark:text-white">Datos de la estaca</h2>
              <div className="space-y-4">
                {renderUnitDataField("stake_name")}
                {renderUnitDataField("stake_president")}
                {renderUnitDataField("stake_first_counsellor")}
                {renderUnitDataField("stake_second_counsellor")}
              </div>
            </section>

            <div aria-live="polite" className={`min-h-5 text-sm text-gray-500 dark:text-gray-400 ${getFontSizeClass()}`}>
              {unitDataSaveMessage?.status === "saving" && (
                <p>Guardando {getFieldLabel(unitDataSaveMessage.field).toLowerCase()}...</p>
              )}
              {unitDataSaveMessage?.status === "saved" && (
                <p>{getFieldLabel(unitDataSaveMessage.field)} guardado.</p>
              )}
              {unitDataSaveMessage?.status === "error" && (
                <p role="alert" className="text-red-600 dark:text-red-400">
                  No se pudo guardar {getFieldLabel(unitDataSaveMessage.field).toLowerCase()}. Sal del campo para reintentar.
                </p>
              )}
            </div>
          </>
        )}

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

      {leaderToReplace && activeLeaders[leaderToReplace] && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-0 md:items-center md:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !replacementSaving) setLeaderToReplace(null)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="leader-replacement-title"
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl dark:bg-gray-800 md:rounded-3xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="leader-replacement-title" className="text-xl font-semibold text-gray-900 dark:text-white">
                  Relevar a {getUnitLeaderLabel(leaderToReplace)}
                </h2>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  {activeLeaders[leaderToReplace].name} se conservará en las agendas anteriores. El sucesor quedará activo para las nuevas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLeaderToReplace(null)}
                disabled={replacementSaving}
                aria-label="Cerrar"
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:hover:bg-gray-700"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>

            <form onSubmit={(event) => void handleReplaceUnitLeader(event)} className="space-y-4">
              <label htmlFor="leader-replacement-name" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                Nombre del sucesor
                <input
                  id="leader-replacement-name"
                  type="text"
                  required
                  autoFocus
                  value={replacementName}
                  onChange={(event) => setReplacementName(event.target.value)}
                  disabled={replacementSaving}
                  autoComplete="name"
                  className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                />
              </label>

              <label htmlFor="leader-replacement-date" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                Fecha efectiva
                <input
                  id="leader-replacement-date"
                  type="date"
                  required
                  max={getLocalDate()}
                  value={replacementDate}
                  onChange={(event) => setReplacementDate(event.target.value)}
                  disabled={replacementSaving}
                  className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                />
              </label>

              {replacementError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{replacementError}</p>}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setLeaderToReplace(null)}
                  disabled={replacementSaving}
                  className="rounded-full border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={replacementSaving || !replacementName.trim() || !replacementDate}
                  className="rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {replacementSaving ? "Guardando relevo..." : "Confirmar relevo"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
