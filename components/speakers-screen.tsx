"use client"

import type React from "react"
import { useState, useEffect, useMemo, useCallback } from "react"
import { type Speaker, type Sexo, type SpeakerOrder, type AssignedSpeaker, SPEAKER_ORDERS } from "../types"
import { apiService } from "../services/apiService"
import { appSettingsService } from "../services/appSettingsService"
import { SearchIcon, PlusIcon, NewRecordIcon, AssignIcon, TrashIcon, CheckIcon } from "./icons"
import { TabButton } from "./common"
import { AgendaSpeakerItem } from "./agenda-items"
import { ConfirmModal } from "./confirm-modal"
import DatePicker from "react-datepicker"
import "react-datepicker/dist/react-datepicker.css"
import { usePreferences } from "../lib/preferences-context"
import { useDebounce } from "../lib/utils"

export const SpeakersScreen: React.FC = () => {
  const { fontSize } = usePreferences()
  const [activeTab, setActiveTab] = useState<"disponibles" | "utilizados">("disponibles")
  const [speakers, setSpeakers] = useState<AssignedSpeaker[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [searchTermUsed, setSearchTermUsed] = useState("")
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<number | null>(null)
  const [showUnassignedSpeakers, setShowUnassignedSpeakers] = useState(false)
  const [expandedSpeakerId, setExpandedSpeakerId] = useState<number | null>(null)
  const [draggedSpeakerId, setDraggedSpeakerId] = useState<number | null>(null)
  const [showMarkAvailableModal, setShowMarkAvailableModal] = useState(false)
  const [speakerToMarkAvailable, setSpeakerToMarkAvailable] = useState<AssignedSpeaker | null>(null)
  const [showAddSpeakerPanel, setShowAddSpeakerPanel] = useState(false)
  const [newSpeakerName, setNewSpeakerName] = useState("")
  const [newSpeakerSexo, setNewSpeakerSexo] = useState<Sexo>("Hombre")
  const [showDeleteSpeakerPanel, setShowDeleteSpeakerPanel] = useState(false)
  const [speakerToDelete, setSpeakerToDelete] = useState<AssignedSpeaker | null>(null)
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false)
  const [speakerToDeleteConfirm, setSpeakerToDeleteConfirm] = useState<AssignedSpeaker | null>(null)
  const [printInvitation, setPrintInvitation] = useState<{
    speaker: AssignedSpeaker
    barrioName: string
    stakeName: string
  } | null>(null)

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

  useEffect(() => {
    const fetchSpeakers = async () => {
      setLoading(true)
      try {
        const data = await apiService.speaker.getSpeakers()
        setSpeakers(data)
      } catch (error) {
        console.error("Failed to fetch speakers", error)
      } finally {
        setLoading(false)
      }
    }
    fetchSpeakers()
  }, [])

  useEffect(() => {
    if (!printInvitation) return

    const handleAfterPrint = () => setPrintInvitation(null)
    let cancelled = false
    window.addEventListener("afterprint", handleAfterPrint)
    const printAfterFontsLoad = async () => {
      try {
        const fontSpecs = [
          { selector: ".invitation-print-unit", size: "24pt" },
          { selector: ".invitation-print-location", size: "18pt" },
          { selector: ".invitation-print-greeting", size: "19pt" },
          { selector: ".invitation-print-name", size: "38pt" },
          { selector: ".invitation-print-comfortaa", size: "15pt" },
        ]
        const loadedFaces = await Promise.all(
          fontSpecs.map(({ selector, size }) => {
            const element = document.querySelector<HTMLElement>(selector)
            if (!element) throw new Error(`Invitation font element not found: ${selector}`)
            const { fontFamily } = window.getComputedStyle(element)
            return document.fonts.load(`${size} ${fontFamily}`, element.textContent ?? "")
          }),
        )

        await document.fonts.ready
        if (loadedFaces.some((faces) => faces.length === 0)) {
          throw new Error("One or more invitation fonts could not be loaded.")
        }
        if (!cancelled) window.print()
      } catch (error) {
        console.error("Failed to load invitation fonts:", error)
        if (!cancelled) {
          alert("No se pudieron cargar las tipografías de la carta. Verifica tu conexión y vuelve a intentar.")
          setPrintInvitation(null)
        }
      }
    }

    void printAfterFontsLoad()

    return () => {
      cancelled = true
      window.removeEventListener("afterprint", handleAfterPrint)
    }
  }, [printInvitation])

  const handlePrintInvitation = useCallback(async (speaker: AssignedSpeaker) => {
    try {
      const settings = await appSettingsService.getSettings()
      const barrioName = settings?.barrio_name?.trim()
      const stakeName = settings?.stake_name?.trim()

      if (!barrioName || !stakeName) {
        alert("Completa el nombre del barrio y de la estaca en Ajustes antes de imprimir la carta.")
        return
      }

      setPrintInvitation({ speaker, barrioName, stakeName })
    } catch (error) {
      console.error("Failed to load unit settings for invitation letter:", error)
      alert("No se pudo cargar la información de la unidad para imprimir la carta.")
    }
  }, [])

  const handleSelectSpeaker = useCallback((id: number) => {
    setSelectedSpeakerId((prevId) => (prevId === id ? null : id))
  }, [])

  const handleUpdateSpeaker = useCallback(async (id: number, updates: Partial<AssignedSpeaker>) => {
    try {
      const updatedSpeaker = await apiService.speaker.updateSpeaker(id, updates)
      setSpeakers((currentSpeakers) => currentSpeakers.map((s) => (s.id === id ? updatedSpeaker : s)))
    } catch (error) {
      console.error("Failed to update speaker:", error)
    }
  }, [])

  const handleSaveAssignedSpeakerText = useCallback(async (
    id: number,
    field: "topic" | "link",
    value: string | null,
  ) => {
    try {
      const updatedSpeaker = await apiService.speaker.updateSpeaker(id, { [field]: value })
      setSpeakers((currentSpeakers) =>
        currentSpeakers.map((speaker) =>
          speaker.id === id ? { ...speaker, [field]: updatedSpeaker[field] } : speaker
        )
      )
    } catch (error) {
      console.error(`Failed to update assigned speaker ${field}:`, error)
      throw error
    }
  }, [])

  const handleDeleteSpeaker = useCallback(async (id: number) => {
    try {
      const speaker = speakers.find(s => s.id === id)
      if (!speaker || !speaker.assignedDate) return

      // Get the agenda for the assigned date
      const agenda = await apiService.agenda.getAgendaByDate(speaker.assignedDate)
      if (!agenda) return

      // Remove the speaker from the agenda
      await apiService.speaker.updateSpeaker(id, { assignedDate: null, order: null })

      // Update local state
      setSpeakers((currentSpeakers) =>
        currentSpeakers.map((s) =>
          s.id === id ? { ...s, assignedDate: null, order: null } : s
        )
      )
    } catch (error) {
      console.error("Failed to delete speaker assignment:", error)
    }
  }, [speakers])

  const handleMarkAvailableClick = (speaker: AssignedSpeaker) => {
    setSpeakerToMarkAvailable(speaker)
    setShowMarkAvailableModal(true)
  }

  const handleMarkAvailableConfirm = async () => {
    if (!speakerToMarkAvailable) return

    try {
      // Usar updateSpeaker con assignedDate: null para eliminar la asignación
      await apiService.speaker.updateSpeaker(speakerToMarkAvailable.id, {
        assignedDate: null,
        order: null,
        topic: null,
        link: null
      })

      // Recargar speakers desde la API para asegurar sincronización
      const data = await apiService.speaker.getSpeakers()
      setSpeakers(data)

      setShowMarkAvailableModal(false)
      setSpeakerToMarkAvailable(null)
    } catch (error) {
      console.error("Failed to mark speaker as available:", error)
      alert("Error al marcar el discursante como disponible")
    }
  }

  const handleMarkAvailableCancel = () => {
    setShowMarkAvailableModal(false)
    setSpeakerToMarkAvailable(null)
  }

  const handleCreateSpeaker = async () => {
    if (!newSpeakerName.trim()) {
      alert("Por favor ingresa el nombre del discursante")
      return
    }

    try {
      await apiService.speaker.createSpeaker({
        name: newSpeakerName.trim(),
        sexo: newSpeakerSexo
      })

      // Recargar speakers desde la API
      const data = await apiService.speaker.getSpeakers()
      setSpeakers(data)

      // Limpiar el formulario y cerrar el panel
      setNewSpeakerName("")
      setNewSpeakerSexo("Hombre")
      setShowAddSpeakerPanel(false)
    } catch (error) {
      console.error("Failed to create speaker:", error)
      alert("Error al crear el discursante")
    }
  }

  const handleCancelAddSpeaker = () => {
    setNewSpeakerName("")
    setNewSpeakerSexo("Hombre")
    setShowAddSpeakerPanel(false)
  }

  const handleDeleteSpeakerClick = () => {
    setShowDeleteSpeakerPanel(true)
  }

  const handleDeleteSpeakerConfirm = async () => {
    if (!speakerToDeleteConfirm) return

    try {
      await apiService.speaker.deleteSpeaker(speakerToDeleteConfirm.id)

      // Recargar speakers desde la API
      const data = await apiService.speaker.getSpeakers()
      setSpeakers(data)

      setShowDeleteConfirmModal(false)
      setSpeakerToDeleteConfirm(null)
      setShowDeleteSpeakerPanel(false)
    } catch (error) {
      console.error("Failed to delete speaker:", error)
      alert("Error al eliminar el discursante")
    }
  }

  const handleDeleteSpeakerCancel = () => {
    setShowDeleteSpeakerPanel(false)
    setSpeakerToDelete(null)
  }

  const handleDeleteConfirmCancel = () => {
    setShowDeleteConfirmModal(false)
    setSpeakerToDeleteConfirm(null)
  }

  const { unassigned, scheduled, used } = useMemo(() => {
    const d = new Date()
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

    const unassigned = speakers.filter((s) => !s.assignedDate)
    const scheduled = speakers.filter((s) => s.assignedDate && s.assignedDate >= todayStr)
    const used = speakers.filter((s) => s.assignedDate && s.assignedDate < todayStr)

    return { unassigned, scheduled, used }
  }, [speakers])

  const filteredAvailableSpeakers = useMemo(() => {
    return unassigned
      .filter((speaker) => speaker.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [unassigned, searchTerm])

  const groupedUsedSpeakers = useMemo(() => {
    const filteredUsed = used.filter((speaker) => 
      speaker.name.toLowerCase().includes(searchTermUsed.toLowerCase())
    )
    
    const grouped = filteredUsed.reduce(
      (acc, speaker) => {
        const date = speaker.assignedDate!
        if (!acc[date]) {
          acc[date] = []
        }
        acc[date].push(speaker)
        return acc
      },
      {} as Record<string, Speaker[]>,
    )

    return Object.entries(grouped).sort(([dateA], [dateB]) => new Date(dateB).getTime() - new Date(dateA).getTime())
  }, [used, searchTermUsed])

  const scheduledSpeakersGroups = useMemo(() => {
    const grouped = scheduled.reduce(
      (acc, speaker) => {
        const date = speaker.assignedDate!
        if (!acc[date]) {
          acc[date] = []
        }
        acc[date].push(speaker)
        return acc
      },
      {} as Record<string, AssignedSpeaker[]>,
    )

    return Object.entries(grouped).sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime())
  }, [scheduled])

  const sortSpeakersByOrder = (speakers: AssignedSpeaker[]) => {
    return [...speakers].sort((a, b) => (a.order || Number.POSITIVE_INFINITY) - (b.order || Number.POSITIVE_INFINITY))
  }

  const handleDragStart = (e: React.DragEvent, id: number) => {
    setDraggedSpeakerId(id)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }

  const handleDrop = async (e: React.DragEvent, targetId: number, dateGroup: string) => {
    e.preventDefault()
    if (draggedSpeakerId === null || draggedSpeakerId === targetId) return

    const groupSpeakers = scheduledSpeakersGroups.find(([d]) => d === dateGroup)?.[1]
    if (!groupSpeakers) return

    const currentList = sortSpeakersByOrder(groupSpeakers as AssignedSpeaker[])
    const dragIndex = currentList.findIndex((s) => s.id === draggedSpeakerId)
    const targetIndex = currentList.findIndex((s) => s.id === targetId)

    if (dragIndex === -1 || targetIndex === -1) return

    const newList = [...currentList]
    const [item] = newList.splice(dragIndex, 1)
    newList.splice(targetIndex, 0, item)

    const newAllSpeakers = [...speakers]
    const updates: Promise<Speaker>[] = []

    newList.forEach((s, index) => {
      const newOrder = (index + 1) as SpeakerOrder
      if (s.order !== newOrder) {
        const globalIndex = newAllSpeakers.findIndex((as) => as.id === s.id)
        if (globalIndex !== -1) {
          newAllSpeakers[globalIndex] = { ...newAllSpeakers[globalIndex], order: newOrder }
          updates.push(apiService.speaker.updateSpeaker(s.id, { order: newOrder }))
        }
      }
    })

    setSpeakers(newAllSpeakers)
    setDraggedSpeakerId(null)

    try {
      await Promise.all(updates)
    } catch (error) {
      console.error("Failed to update speaker order", error)
    }
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
      <div className="p-4 bg-white dark:bg-gray-800 shadow-md sticky top-0 z-10">
        <div className="flex border-b">
          <TabButton
            title="Asignados"
            isActive={activeTab === "disponibles"}
            onClick={() => setActiveTab("disponibles")}
            fontSizeClass={getFontSizeClass()}
          />
          <TabButton
            title="Ya discursaron"
            isActive={activeTab === "utilizados"}
            onClick={() => setActiveTab("utilizados")}
            fontSizeClass={getFontSizeClass()}
          />
        </div>
      </div>

      <div className="dark:bg-gray-900 flex-grow flex flex-col overflow-hidden relative">
        {loading ? (
          <p className="text-center text-gray-500 p-4">Cargando...</p>
        ) : activeTab === "disponibles" ? (
          <>
            <div className={`absolute inset-0 overflow-y-auto p-4 space-y-6 pb-24 ${getFontSizeClass()}`}>
              {scheduledSpeakersGroups.map(([date, speakersInDate]) => (
                <div key={date}>
                  <h2 className={`text-sm font-semibold text-gray-500 mb-2 ${getFontSizeClass()}`}>
                    {(() => {
                      const dateObj = new Date(date + "T00:00:00")
                      const month = dateObj.toLocaleDateString("es-ES", { month: "long" })
                      const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1)
                      const day = dateObj.getDate()
                      const year = dateObj.getFullYear()
                      const weekday = dateObj.toLocaleDateString("es-ES", { weekday: "long" })
                      return `${capitalizedMonth} ${day} de ${year}, ${weekday}`
                    })()}
                  </h2>
                  <div className="space-y-2">
                    {sortSpeakersByOrder(speakersInDate as AssignedSpeaker[]).map((speaker) => (
                      <AgendaSpeakerItem
                        key={speaker.id}
                        speaker={speaker as AssignedSpeaker}
                        onUpdate={handleUpdateSpeaker}
                        onSaveTextField={handleSaveAssignedSpeakerText}
                        onDelete={handleDeleteSpeaker}
                        onPrintInvitation={handlePrintInvitation}
                        isExpanded={expandedSpeakerId === speaker.id}
                        onToggleExpand={() => setExpandedSpeakerId((prev) => (prev === speaker.id ? null : speaker.id))}
                        draggable
                        onDragStart={(e) => handleDragStart(e, speaker.id)}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, speaker.id, date)}
                        isDragging={draggedSpeakerId === speaker.id}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {showUnassignedSpeakers && (
              <>
                <div className="absolute inset-0 bg-black/50 z-40" onClick={() => setShowUnassignedSpeakers(false)} />
                <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-50 max-h-[80%] flex flex-col animate-fade-in-up">
                  <div className="p-4 border-b border-gray-100">
                    <div className="relative">
                      <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Buscar por nombre"
                        className="w-full pl-10 pr-4 py-2 border rounded-lg bg-gray-800 text-white border-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="overflow-y-auto p-4 pt-0 space-y-2 flex-1">
                    <div className="pt-4 pb-24">
                      {filteredAvailableSpeakers.length > 0 ? (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 divide-y divide-gray-200">
                          {filteredAvailableSpeakers.map((speaker) => (
                            <EditableSpeakerItem
                              key={speaker.id}
                              speaker={speaker}
                              onUpdate={handleUpdateSpeaker}
                              isSelected={selectedSpeakerId === speaker.id}
                              onSelect={() => handleSelectSpeaker(speaker.id)}
                            />
                          ))}
                        </div>
                      ) : (
                        <p className="text-center text-gray-500">No hay discursantes disponibles.</p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        ) : (
          <div className={`dark:bg-gray-800 overflow-y-auto p-4 space-y-6 ${getFontSizeClass()}`}>

            <div className="mb-4">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar por nombre"
                  className="w-full pl-10 pr-4 py-2 border rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-white border-gray-300 dark:border-gray-700 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  value={searchTermUsed}
                  onChange={(e) => setSearchTermUsed(e.target.value)}
                />
              </div>
            </div>

            {groupedUsedSpeakers.map(([date, speakersInDate]) => (
              <div key={date}>
                <h2 className={`text-sm font-semibold text-gray-500 dark:text-gray-400 mb-2 ${getFontSizeClass()}`}>
                  {(() => {
                    const dateObj = new Date(date + "T00:00:00")
                    const month = dateObj.toLocaleDateString("es-ES", { month: "long" })
                    const capitalizedMonth = month.charAt(0).toUpperCase() + month.slice(1)
                    const day = dateObj.getDate()
                    const year = dateObj.getFullYear()
                    const weekday = dateObj.toLocaleDateString("es-ES", { weekday: "long" })
                    return `${capitalizedMonth} ${day} de ${year}, ${weekday}`
                  })()}
                </h2>
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
                  {sortSpeakersByOrder(speakersInDate as AssignedSpeaker[]).map((speaker) => (
                    <div
                      key={speaker.id}
                      className="p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      onClick={() => handleMarkAvailableClick(speaker as AssignedSpeaker)}
                    >
                      <SpeakerItemContent speaker={speaker as AssignedSpeaker} fontSizeClass={getFontSizeClass()} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        {activeTab === "disponibles" && !showUnassignedSpeakers && (
          <>
            <button
              onClick={() => setShowAddSpeakerPanel(true)}
              className="absolute bottom-48 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-20"
              aria-label="Agregar nuevo discursante"
              title="Agregar nuevo discursante"
            >
              <PlusIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => handleDeleteSpeakerClick()}
              className="absolute bottom-32 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-20"
              aria-label="Eliminar discursante"
              title="Eliminar discursante"
            >
              <TrashIcon className="w-6 h-6" />
            </button>
            <button
              onClick={() => setShowUnassignedSpeakers(true)}
              className="absolute bottom-16 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-20"
              aria-label="Mostrar discursantes sin asignar"
              title="Asignar discursante"
            >
              <CheckIcon className="w-6 h-6" />
            </button>
          </>
        )}
        {activeTab === "disponibles" && showUnassignedSpeakers && (
          <button
            onClick={() => setShowUnassignedSpeakers(false)}
            className="absolute bottom-16 right-6 bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-[60] text-sm font-medium"
            aria-label="Ocultar discursantes sin asignar"
          >
            Ocultar
          </button>
        )}

        {showAddSpeakerPanel && (
          <>
            <div className="absolute inset-0 bg-black/50 z-40" onClick={handleCancelAddSpeaker} />
            <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 rounded-t-3xl shadow-2xl z-50 max-h-[80%] flex flex-col animate-fade-in-up">
              <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                <h3 className={`text-lg font-semibold text-gray-800 dark:text-white ${getFontSizeClass()}`}>
                  Agregar nuevo discursante
                </h3>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className={`block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 ${getFontSizeClass()}`}>
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={newSpeakerName}
                    onChange={(e) => setNewSpeakerName(e.target.value)}
                    placeholder="Nombre del discursante"
                    className={`w-full p-3 border rounded-lg bg-gray-800 text-white border-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none ${getFontSizeClass()}`}
                    autoFocus
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 ${getFontSizeClass()}`}>
                    Sexo
                  </label>
                  <select
                    value={newSpeakerSexo}
                    onChange={(e) => setNewSpeakerSexo(e.target.value as Sexo)}
                    className={`w-full p-3 border rounded-lg bg-gray-800 text-white border-gray-800 appearance-none focus:ring-2 focus:ring-green-500 focus:outline-none ${getFontSizeClass()}`}
                  >
                    <option value="Hombre">Hombre</option>
                    <option value="Mujer">Mujer</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={handleCancelAddSpeaker}
                    className="flex-1 px-4 py-3 bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg font-medium hover:bg-gray-400 dark:hover:bg-gray-600 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleCreateSpeaker}
                    className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                  >
                    Agregar
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {showDeleteSpeakerPanel && (
          <>
            <div className="absolute inset-0 bg-black/50 z-40" onClick={handleDeleteSpeakerCancel} />
            <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 rounded-t-3xl shadow-2xl z-50 max-h-[80%] flex flex-col animate-fade-in-up">
              <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                <h3 className={`text-lg font-semibold text-gray-800 dark:text-white ${getFontSizeClass()}`}>
                  Eliminar discursante
                </h3>
              </div>
              <div className="p-4">
                <p className={`text-sm text-gray-600 dark:text-gray-400 mb-4 ${getFontSizeClass()}`}>
                  Selecciona el discursante que deseas eliminar de la base de datos:
                </p>
                <div className="overflow-y-auto max-h-[400px] space-y-2">
                  {speakers.length > 0 ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
                      {speakers.map((speaker) => (
                        <div
                          key={speaker.id}
                          className="p-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <SpeakerItemContent
                            speaker={speaker}
                            showIcon={false}
                            showTopic={false}
                            fontSizeClass={getFontSizeClass()}
                          />
                          <button
                            onClick={() => {
                              setSpeakerToDeleteConfirm(speaker)
                              setShowDeleteConfirmModal(true)
                            }}
                            className="ml-3 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                            aria-label={`Eliminar ${speaker.name}`}
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500">No hay discursantes disponibles.</p>
                  )}
                </div>
                <div className="mt-4">
                  <button
                    onClick={handleDeleteSpeakerCancel}
                    className="w-full px-4 py-3 bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg font-medium hover:bg-gray-400 dark:hover:bg-gray-600 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      {printInvitation && (
        <article className="invitation-print-root" aria-label="Carta de invitación">
          <header className="invitation-print-header">
            <div className="invitation-print-unit">
              <p>Barrio {printInvitation.barrioName}</p>
              <p>Estaca {printInvitation.stakeName}</p>
            </div>
            <p className="invitation-print-location">
              Guatemala, {new Date().toLocaleDateString("es-GT")}
            </p>
          </header>
          <div className="invitation-print-rule" />
          <main className="invitation-print-body">
            <p className="invitation-print-greeting invitation-print-comfortaa">
              Estimad{printInvitation.speaker.sexo === "Mujer" ? "a hermana" : "o hermano"}:
            </p>
            <p className="invitation-print-name">{printInvitation.speaker.name}</p>
            <p className="invitation-print-comfortaa">
              Es un placer para nosotros saludarle y extenderle una cordial invitación para que comparta un discurso con los demás santos el próximo:
            </p>
            <p className="invitation-print-assigned-date invitation-print-comfortaa">
              {printInvitation.speaker.assignedDate
                ? new Date(`${printInvitation.speaker.assignedDate}T00:00:00`).toLocaleDateString("es-GT", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : ""}
            </p>
            <p className="invitation-print-comfortaa">
              Le sugerimos que pida la guía e inspiración del Espíritu Santo para preparar esta importante asignación. Recomendamos que utilice principalmente las sagradas escrituras y las palabras de los profetas y apóstoles de estos últimos días.
            </p>
            <p className="invitation-print-topic-label invitation-print-comfortaa">El tema de su discurso es:</p>
            <p className="invitation-print-topic invitation-print-comfortaa">
              {printInvitation.speaker.topic || "Tema por definir"}
            </p>
            <p className="invitation-print-comfortaa">
              El tiempo asignado para su discurso es de 8 a 10 minutos. Agradeceríamos mucho su participación y que se presente con 15 minutos de anticipación a la reunión. Rogamos que el Padre Celestial le ayude a declarar Sus palabras ese día.
            </p>
            <p className="invitation-print-closing invitation-print-comfortaa">
              Atentamente,
              <br />
              <span className="invitation-print-bishopric">El Obispado</span>
            </p>
          </main>
        </article>
      )}
      <ConfirmModal
        isOpen={showMarkAvailableModal}
        title="Marcar como disponible"
        message={`¿Deseas marcar a ${speakerToMarkAvailable?.name} como disponible?`}
        onConfirm={handleMarkAvailableConfirm}
        onCancel={handleMarkAvailableCancel}
        confirmText="Marcar disponible"
        cancelText="Cancelar"
      />
      <ConfirmModal
        isOpen={showDeleteConfirmModal}
        title="Eliminar discursante"
        message={`¿Estás seguro de que deseas eliminar a ${speakerToDeleteConfirm?.name} de la base de datos? Esta acción no se puede deshacer.`}
        onConfirm={handleDeleteSpeakerConfirm}
        onCancel={handleDeleteConfirmCancel}
        confirmText="Eliminar"
        cancelText="Cancelar"
      />
    </div>
  )
}

const SpeakerItemContent: React.FC<{ speaker: AssignedSpeaker; showIcon?: boolean; showTopic?: boolean; fontSizeClass?: string }> = ({
  speaker,
  showIcon = true,
  showTopic = true,
  fontSizeClass = "",
}) => (
  <div className="flex items-center space-x-3">
    {showIcon && speaker.order && (
      <div className="bg-gray-200 dark:bg-gray-700 rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0">
        <span className={`text-sm font-bold text-gray-600 dark:text-gray-300 ${fontSizeClass}`}>{speaker.order}º</span>
      </div>
    )}
    <div className="flex-grow">
      <p className={`font-bold text-gray-800 dark:text-white ${fontSizeClass}`}>{speaker.name}</p>
      {showTopic && speaker.topic && <p className={`text-sm text-gray-500 dark:text-gray-400 ${fontSizeClass}`}>{speaker.topic}</p>}
    </div>
  </div>
)

interface EditableSpeakerItemProps {
  speaker: AssignedSpeaker
  onUpdate: (id: number, updates: Partial<AssignedSpeaker>) => void
  isSelected: boolean
  onSelect: () => void
}

const EditableSpeakerItem: React.FC<EditableSpeakerItemProps> = ({ speaker, onUpdate, isSelected, onSelect }) => {
  const { fontSize } = usePreferences()
  
  // Local state for form fields
  const [localTopic, setLocalTopic] = useState(speaker.topic || "")
  const [localLink, setLocalLink] = useState(speaker.link || "")
  const [localSexo, setLocalSexo] = useState(speaker.sexo)
  const [localOrder, setLocalOrder] = useState(speaker.order || "")

  // Sync local state when speaker prop changes
  useEffect(() => {
    setLocalTopic(speaker.topic || "")
    setLocalLink(speaker.link || "")
    setLocalSexo(speaker.sexo)
    setLocalOrder(speaker.order || "")
  }, [speaker.topic, speaker.link, speaker.sexo, speaker.order])

  // Debounced update function using custom hook
  const debouncedUpdate = useDebounce((id: number, updates: Partial<AssignedSpeaker>) => {
    onUpdate(id, updates)
  }, 800)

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

  const handleDateChange = (date: Date | null) => {
    // Guardar fecha junto con el orden actual
    onUpdate(speaker.id, {
      assignedDate: date ? date.toISOString().split('T')[0] : null,
      order: speaker.order
    })
  }

  const handleOrderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value ? (Number.parseInt(e.target.value, 10) as SpeakerOrder) : null
    setLocalOrder(e.target.value)
    // Guardar orden junto con la fecha actual
    debouncedUpdate(speaker.id, {
      order: value,
      assignedDate: speaker.assignedDate
    })
  }

  const handleTopicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setLocalTopic(value)
    debouncedUpdate(speaker.id, { topic: value || null })
  }

  const handleSexoChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value as Sexo
    setLocalSexo(value)
    debouncedUpdate(speaker.id, { sexo: value })
  }

  const handleLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setLocalLink(value)
    debouncedUpdate(speaker.id, { link: value || null })
  }

  return (
    <div className="p-3">
      <div onClick={onSelect} className="cursor-pointer">
        <SpeakerItemContent
          speaker={speaker}
          showIcon={false}
          showTopic={!isSelected && speaker.assignedDate !== null && speaker.topic !== null}
          fontSizeClass={getFontSizeClass()}
        />
      </div>
      {isSelected && (
        <div className="mt-3 flex flex-col gap-2">

          <div className="grid grid-cols-3 sm:grid-cols-3 gap-2">
            <select
              className={`text-sm p-2 border rounded-md bg-gray-800 text-white border-gray-800 appearance-none text-center w-full ${getFontSizeClass()}`}
              value={localSexo}
              onChange={handleSexoChange}
            >
              <option value="Hombre">Hombre</option>
              <option value="Mujer">Mujer</option>
            </select>
            <select
              className={`text-sm p-2 border rounded-md bg-gray-800 text-white border-gray-800 appearance-none w-full ${getFontSizeClass()}`}
              value={localOrder}
              onChange={handleOrderChange}
            >
              <option value="">Orden</option>
              {SPEAKER_ORDERS.map((o) => (
                <option key={o} value={o}>
                  {o}º
                </option>
              ))}
            </select>
            <DatePicker
              selected={speaker.assignedDate ? new Date(speaker.assignedDate) : null}
              onChange={handleDateChange}
              disabled={!speaker.order}
              className={`text-sm p-2 border rounded-md bg-gray-800 text-white border-gray-800 placeholder-gray-400 disabled:opacity-50 disabled:cursor-not-allowed w-full ${getFontSizeClass()}`}
              dateFormat="yyyy-MM-dd"
              placeholderText="Seleccionar fecha"
              isClearable
              showMonthDropdown
              showYearDropdown
              dropdownMode="select"
            />
          </div>
        </div>
      )}
    </div>
  )
}
