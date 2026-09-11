"use client"

import type React from "react"
import { useState, useEffect, useMemo } from "react"
import { type Hymn, type Speaker, type SpeakerOrder, HYMN_ORDERS } from "../types"
import { apiService } from "../services/apiService"
import { CalendarIcon, SearchIcon, PlusIcon, ChevronDownIcon } from "./icons"
import { AgendaSpeakerItem, AgendaHymnItem } from "./agenda-items"

const AgendaCreationForm: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState("")
  const [allSpeakers, setAllSpeakers] = useState<Speaker[]>([])
  const [allHymns, setAllHymns] = useState<Hymn[]>([])
  const [assignedSpeakers, setAssignedSpeakers] = useState<Speaker[]>([])
  const [assignedHymns, setAssignedHymns] = useState<Hymn[]>([])
  const [loading, setLoading] = useState(false)
  const [sheetType, setSheetType] = useState<"speakers" | "hymns" | null>(null)
  const [sheetSearchTerm, setSheetSearchTerm] = useState("")
  const [draggedSpeakerId, setDraggedSpeakerId] = useState<number | null>(null)
  const [draggedHymnId, setDraggedHymnId] = useState<number | null>(null)
  const [expandedSpeakerId, setExpandedSpeakerId] = useState<number | null>(null)
  const [expandedHymnId, setExpandedHymnId] = useState<number | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const [speakersData, hymnsData] = await Promise.all([apiService.speaker.getSpeakers(), apiService.hymn.getHymns()])
        setAllSpeakers(speakersData)
        setAllHymns(hymnsData)
      } catch (error) {
        console.error("Failed to fetch data", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  // Cargar asignaciones cuando se selecciona una fecha
  useEffect(() => {
    const fetchAssignments = async () => {
      if (!selectedDate) {
        setAssignedSpeakers([])
        setAssignedHymns([])
        return
      }
      
      setLoading(true)
      try {
        const [speakersData, hymnsData] = await Promise.all([
          apiService.speaker.getSpeakersWithAssignments(selectedDate),
          apiService.hymn.getHymnsWithAssignments(selectedDate)
        ])
        setAssignedSpeakers(speakersData)
        setAssignedHymns(hymnsData)
      } catch (error) {
        console.error("Failed to fetch assignments", error)
      } finally {
        setLoading(false)
      }
    }
    fetchAssignments()
  }, [selectedDate])

  const sortedAssignedSpeakers = useMemo(
    () =>
      assignedSpeakers
        .sort((a, b) => (a.order || Number.POSITIVE_INFINITY) - (b.order || Number.POSITIVE_INFINITY)),
    [assignedSpeakers],
  )

  const sortedAssignedHymns = useMemo(
    () =>
      assignedHymns
        .sort((a, b) => {
          const orderA = HYMN_ORDERS.indexOf(a.order!)
          const orderB = HYMN_ORDERS.indexOf(b.order!)
          return (
            (orderA === -1 ? Number.POSITIVE_INFINITY : orderA) - (orderB === -1 ? Number.POSITIVE_INFINITY : orderB)
          )
        }),
    [assignedHymns],
  )

  const availableSpeakers = useMemo(() => allSpeakers.filter((s) => !s.assignedDate), [allSpeakers])
  const availableHymns = useMemo(() => allHymns.filter((h) => !h.assignedDate), [allHymns])

  const filteredList = useMemo(() => {
    if (sheetType === "speakers") {
      return availableSpeakers
        .filter((s) => s.name.toLowerCase().includes(sheetSearchTerm.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name))
    } else if (sheetType === "hymns") {
      return availableHymns
        .filter(
          (h) =>
            h.title.toLowerCase().includes(sheetSearchTerm.toLowerCase()) ||
            h.number.toString().includes(sheetSearchTerm),
        )
        .sort((a, b) => a.number - b.number)
    }
    return []
  }, [sheetType, availableSpeakers, availableHymns, sheetSearchTerm])

  const handleAssign = async (item: Speaker | Hymn) => {
    if (!selectedDate) {
      alert("Por favor selecciona una fecha primero.")
      return
    }

    if (sheetType === "speakers") {
      const s = item as Speaker
      const updated = await apiService.speaker.updateSpeaker(s.id, { assignedDate: selectedDate })
      setAllSpeakers((prev) => prev.map((p) => (p.id === s.id ? updated : p)))
      // Actualizar asignaciones
      setAssignedSpeakers((prev) => [...prev, updated])
    } else {
      const h = item as Hymn
      const updated = await apiService.hymn.updateHymn(h.id, { assignedDate: selectedDate })
      setAllHymns((prev) => prev.map((p) => (p.id === h.id ? updated : p)))
      // Actualizar asignaciones
      setAssignedHymns((prev) => [...prev, updated])
    }
    setSheetType(null)
    setSheetSearchTerm("")
  }

  const handleUpdateSpeaker = async (id: number, updates: Partial<Speaker>) => {
    setAllSpeakers((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)))
    try {
      await apiService.speaker.updateSpeaker(id, updates)
    } catch (error) {
      console.error("Failed to update speaker", error)
    }
  }

  const handleUpdateHymn = async (id: number, updates: Partial<Hymn>) => {
    setAllHymns((prev) => prev.map((h) => (h.id === id ? { ...h, ...updates } : h)))
    try {
      await apiService.hymn.updateHymn(id, updates)
    } catch (error) {
      console.error("Failed to update hymn", error)
    }
  }

  const handleDragStart = (e: React.DragEvent, id: number) => {
    setDraggedSpeakerId(id)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleHymnDragStart = (e: React.DragEvent, id: number) => {
    setDraggedHymnId(id)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }

  const handleDrop = async (e: React.DragEvent, targetId: number) => {
    e.preventDefault()
    if (draggedSpeakerId === null || draggedSpeakerId === targetId) return

    const currentList = [...sortedAssignedSpeakers]
    const dragIndex = currentList.findIndex((s) => s.id === draggedSpeakerId)
    const targetIndex = currentList.findIndex((s) => s.id === targetId)

    if (dragIndex < 0 || targetIndex < 0) return

    const [draggedItem] = currentList.splice(dragIndex, 1)
    currentList.splice(targetIndex, 0, draggedItem)

    const newAllSpeakers = [...allSpeakers]
    const updates: Promise<Speaker>[] = []

    currentList.forEach((s, index) => {
      const newOrder = (index + 1) as SpeakerOrder
      if (s.order !== newOrder) {
        const globalIndex = newAllSpeakers.findIndex((as) => as.id === s.id)
        if (globalIndex !== -1) {
          newAllSpeakers[globalIndex] = { ...newAllSpeakers[globalIndex], order: newOrder }
          updates.push(apiService.speaker.updateSpeaker(s.id, { order: newOrder }))
        }
      }
    })

    setAllSpeakers(newAllSpeakers)
    setDraggedSpeakerId(null)

    try {
      await Promise.all(updates)
    } catch (error) {
      console.error("Failed to update speaker order", error)
    }
  }

  const handleHymnDrop = async (e: React.DragEvent, targetId: number) => {
    e.preventDefault()
    if (draggedHymnId === null || draggedHymnId === targetId) return

    const currentList = [...sortedAssignedHymns]
    const dragIndex = currentList.findIndex((h) => h.id === draggedHymnId)
    const targetIndex = currentList.findIndex((h) => h.id === targetId)

    if (dragIndex < 0 || targetIndex < 0) return

    const [draggedItem] = currentList.splice(dragIndex, 1)
    currentList.splice(targetIndex, 0, draggedItem)

    const newAllHymns = [...allHymns]
    const updates: Promise<Hymn>[] = []

    currentList.forEach((h, index) => {
      const newOrder = HYMN_ORDERS[index]
      if (newOrder && h.order !== newOrder) {
        const globalIndex = newAllHymns.findIndex((ah) => ah.id === h.id)
        if (globalIndex !== -1) {
          newAllHymns[globalIndex] = { ...newAllHymns[globalIndex], order: newOrder }
          updates.push(apiService.hymn.updateHymn(h.id, { order: newOrder }))
        }
      }
    })

    setAllHymns(newAllHymns)
    setDraggedHymnId(null)
    try {
      await Promise.all(updates)
    } catch (error) {
      console.error("Failed to update hymn order", error)
    }
  }

  const CheckboxItem: React.FC<{ label: string }> = ({ label }) => (
    <div className="flex items-center">
      <input
        id={`agenda-${label}`}
        name={label}
        type="checkbox"
        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
      />
      <label htmlFor={`agenda-${label}`} className="ml-2 block text-sm text-gray-700">
        {label}
      </label>
    </div>
  )

  const SpeakerItemContent: React.FC<{ speaker: Speaker; showIcon?: boolean; showTopic?: boolean }> = ({
    speaker,
    showIcon = true,
    showTopic = true,
  }) => (
    <div className="flex items-center space-x-3">
      {showIcon && speaker.order && (
        <div className="bg-gray-200 rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0">
          <span className="text-sm font-bold text-gray-600">{speaker.order}º</span>
        </div>
      )}
      <div className="flex-grow">
        <p className="font-bold text-gray-800">{speaker.name}</p>
        {showTopic && speaker.topic && <p className="text-sm text-gray-500">{speaker.topic}</p>}
      </div>
    </div>
  )

  const HymnItemContent: React.FC<{ hymn: Hymn; showIcon?: boolean }> = ({ hymn, showIcon = true }) => (
    <div className="flex items-center space-x-3">
      {showIcon && (
        <div className="bg-gray-200 rounded p-2 flex-shrink-0">
          <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
          </svg>
        </div>
      )}
      <div className="flex-grow">
        <p className="font-bold text-gray-800">
          {hymn.number} - {hymn.title}
        </p>
        {hymn.order && <p className="text-sm text-gray-500">{hymn.order}</p>}
      </div>
    </div>
  )

  return (
    <div className="h-screen overflow-y-auto">
      <div className="p-4 space-y-6 pb-32">
        <div className="relative">
          <div className="w-full px-3 py-2 text-gray-500 bg-white border border-gray-300 rounded-md appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500">
            {selectedDate
              ? new Date(selectedDate + "T00:00:00").toLocaleDateString("es-ES", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : "Fecha:"}
          </div>
          <input
            type="date"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={(e) => setSelectedDate(e.target.value)}
            value={selectedDate}
          />
          <ChevronDownIcon className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <input
          type="text"
          placeholder="Tip de agenda"
          className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="grid grid-cols-2 gap-4">
          <CheckboxItem label="Barrio" />
          <CheckboxItem label="Rama" />
          <CheckboxItem label="Estaca" />
          <CheckboxItem label="Distrito" />
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Dirige"
            className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="Preside"
            className="w-full px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-2">
          <CheckboxItem label="Asuntos de barrio" />
          <CheckboxItem label="Asuntos de estaca" />
          <CheckboxItem label="Domingo de testimonios" />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-gray-800">Discursantes:</h2>
            <button
              onClick={() => {
                if (!selectedDate) {
                  alert("Selecciona una fecha primero")
                  return
                }
                setSheetType("speakers")
              }}
              className="text-blue-600 hover:bg-blue-50 p-1 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Añadir discursante"
            >
              <PlusIcon className="w-6 h-6" />
            </button>
          </div>
          <div className="space-y-2">
            {loading ? (
              <p className="text-sm text-gray-500">Buscando...</p>
            ) : sortedAssignedSpeakers.length > 0 ? (
              sortedAssignedSpeakers.map((speaker) => (
                <AgendaSpeakerItem
                  key={speaker.id}
                  speaker={speaker}
                  draggable
                  onDragStart={(e) => handleDragStart(e, speaker.id)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, speaker.id)}
                  isDragging={draggedSpeakerId === speaker.id}
                  onUpdate={handleUpdateSpeaker}
                  isExpanded={expandedSpeakerId === speaker.id}
                  onToggleExpand={() => setExpandedSpeakerId((prev) => (prev === speaker.id ? null : speaker.id))}
                />
              ))
            ) : (
              selectedDate && <p className="text-sm text-gray-500">No hay discursantes asignados.</p>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold text-gray-800">Himnos:</h2>
            <button
              onClick={() => {
                if (!selectedDate) {
                  alert("Selecciona una fecha primero")
                  return
                }
                setSheetType("hymns")
              }}
              className="text-blue-600 hover:bg-blue-50 p-1 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              aria-label="Añadir himno"
            >
              <PlusIcon className="w-6 h-6" />
            </button>
          </div>
          <div className="space-y-2">
            {loading ? (
              <p className="text-sm text-gray-500">Buscando...</p>
            ) : sortedAssignedHymns.length > 0 ? (
              sortedAssignedHymns.map((hymn) => (
                <AgendaHymnItem
                  key={hymn.id}
                  hymn={hymn}
                  draggable
                  onDragStart={(e) => handleHymnDragStart(e, hymn.id)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleHymnDrop(e, hymn.id)}
                  isDragging={draggedHymnId === hymn.id}
                  onUpdate={handleUpdateHymn}
                  isExpanded={expandedHymnId === hymn.id}
                  onToggleExpand={() => setExpandedHymnId((prev) => (prev === hymn.id ? null : hymn.id))}
                />
              ))
            ) : (
              selectedDate && <p className="text-sm text-gray-500">No hay himnos asignados.</p>
            )}
          </div>
        </div>

        <div className="absolute bottom-20 left-4 right-4 z-10">
          <button className="w-full bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform flex items-center justify-center space-x-2 text-sm font-medium">
            <PlusIcon className="w-5 h-5" />
            <span>Añadir</span>
          </button>
        </div>

        {sheetType && (
          <>
            <div
              className="absolute inset-0 bg-black/50 z-40"
              onClick={() => {
                setSheetType(null)
                setSheetSearchTerm("")
              }}
            />
            <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-50 max-h-[80%] flex flex-col animate-fade-in-up">
              <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-800">
                  {sheetType === "speakers" ? "Seleccionar Discursante" : "Seleccionar Himno"}
                </h3>
                <button
                  onClick={() => {
                    setSheetType(null)
                    setSheetSearchTerm("")
                  }}
                  className="p-2 bg-gray-100 rounded-full hover:bg-gray-200"
                >
                  <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-4 border-b border-gray-100 pt-2">
                <div className="relative">
                  <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder={sheetType === "speakers" ? "Buscar por nombre" : "Buscar por nombre o número"}
                    className="w-full pl-10 pr-4 py-2 border rounded-lg bg-gray-800 text-white border-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    value={sheetSearchTerm}
                    onChange={(e) => setSheetSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div className="overflow-y-auto p-4 pt-0 space-y-2 flex-1">
                <div className="pt-4 pb-10">
                  {filteredList.length > 0 ? (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 divide-y divide-gray-200">
                      {filteredList.map((item) => (
                        <div
                          key={(item as any).id}
                          onClick={() => handleAssign(item)}
                          className="p-3 cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                          {sheetType === "speakers" ? (
                            <SpeakerItemContent speaker={item as Speaker} showIcon={false} showTopic={false} />
                          ) : (
                            <HymnItemContent hymn={item as Hymn} showIcon={true} />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 mt-4">
                      No hay {sheetType === "speakers" ? "discursantes" : "himnos"} disponibles.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export const AgendaScreen: React.FC = () => {
  const [isCreating, setIsCreating] = useState(false)

  if (isCreating) {
    return <AgendaCreationForm />
  }

  return (
    <div className="p-4 flex flex-col items-center justify-center h-full relative">
      <div className="flex flex-col items-center text-center">
        <CalendarIcon className="w-24 h-24 text-gray-300 mb-4" />
        <h1 className="text-2xl font-bold text-gray-800">Agenda</h1>
        <p className="text-gray-500 text-center mt-2">Crea nuevas agendas</p>
      </div>
      <button
        onClick={() => setIsCreating(true)}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform flex items-center justify-center space-x-2 text-sm font-medium"
        aria-label="Crear nueva agenda"
      >
        <PlusIcon className="w-5 h-5" />
        <span>Crear nueva</span>
      </button>
    </div>
  )
}
