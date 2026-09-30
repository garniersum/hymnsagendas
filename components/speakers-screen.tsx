"use client"

import type React from "react"
import { useState, useEffect, useMemo, useCallback } from "react"
import { type Speaker, type Sexo, type SpeakerOrder, type AssignedSpeaker, SPEAKER_ORDERS } from "../types"
import { apiService } from "../services/apiService"
import { SearchIcon, PlusIcon } from "./icons"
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
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<number | null>(null)
  const [showUnassignedSpeakers, setShowUnassignedSpeakers] = useState(false)
  const [expandedSpeakerId, setExpandedSpeakerId] = useState<number | null>(null)
  const [draggedSpeakerId, setDraggedSpeakerId] = useState<number | null>(null)
  const [showMarkAvailableModal, setShowMarkAvailableModal] = useState(false)
  const [speakerToMarkAvailable, setSpeakerToMarkAvailable] = useState<AssignedSpeaker | null>(null)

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
    const grouped = used.reduce(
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
  }, [used])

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
                        onDelete={handleDeleteSpeaker}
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
          <button
            onClick={() => setShowUnassignedSpeakers(true)}
            className="absolute bottom-16 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-20"
            aria-label="Mostrar discursantes sin asignar"
          >
            <PlusIcon className="w-6 h-6" />
          </button>
        )}
        {activeTab === "disponibles" && showUnassignedSpeakers && (
          <button
            onClick={() => setShowUnassignedSpeakers(false)}
            className="absolute bottom-16 right-6 bg-gray-700 text-white rounded-full px-6 py-3 shadow-lg hover:bg-gray-800 active:scale-95 transition-transform z-[60] text-sm font-medium"
            aria-label="Ocultar discursantes sin asignar"
          >
            Ocultar
          </button>
        )}
      </div>
      <ConfirmModal
        isOpen={showMarkAvailableModal}
        title="Marcar como disponible"
        message={`¿Deseas marcar a ${speakerToMarkAvailable?.name} como disponible?`}
        onConfirm={handleMarkAvailableConfirm}
        onCancel={handleMarkAvailableCancel}
        confirmText="Marcar disponible"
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
