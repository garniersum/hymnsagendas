"use client"

import type React from "react"
import { useState, useEffect, useMemo, useCallback } from "react"
import { type Hymn, type HymnOrder, type AssignedHymn, HYMN_ORDERS, type HymnCollection, type HymnTopic } from "../types"
import { apiService } from "../services/apiService"
import { SearchIcon, MusicNoteIcon, PlusIcon, TrashIcon, CheckIcon } from "./icons"
import { TabButton } from "./common"
import { AgendaHymnItem } from "./agenda-items"
import { ConfirmModal } from "./confirm-modal"
import DatePicker from "react-datepicker"
import "react-datepicker/dist/react-datepicker.css"
import { usePreferences } from "../lib/preferences-context"
import { useDebounce } from "../lib/utils"
import { useAuth } from "../lib/auth-context"

export const HymnsScreen: React.FC<{ onAddPanelChange?: (isOpen: boolean) => void }> = ({ onAddPanelChange }) => {
  const { fontSize } = usePreferences()
  const { isCatalogAdmin } = useAuth()
  const [activeTab, setActiveTab] = useState<"disponibles" | "utilizados">("disponibles")
  const [hymns, setHymns] = useState<AssignedHymn[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [searchTermUsed, setSearchTermUsed] = useState("")
  const [selectedHymnId, setSelectedHymnId] = useState<number | null>(null)
  const [showUnassignedHymns, setShowUnassignedHymns] = useState(false)
  const [draggedHymnId, setDraggedHymnId] = useState<number | null>(null)
  const [expandedHymnId, setExpandedHymnId] = useState<number | null>(null)
  const [showMarkAvailableModal, setShowMarkAvailableModal] = useState(false)
  const [hymnToMarkAvailable, setHymnToMarkAvailable] = useState<AssignedHymn | null>(null)
  const [collections, setCollections] = useState<HymnCollection[]>([])
  const [selectedCollectionId, setSelectedCollectionId] = useState<number | null>(null)
  const [topics, setTopics] = useState<HymnTopic[]>([])
  const [showAddHymnPanel, setShowAddHymnPanel] = useState(false)
  const [newHymnNumber, setNewHymnNumber] = useState("")
  const [newHymnTitle, setNewHymnTitle] = useState("")
  const [newHymnCollectionId, setNewHymnCollectionId] = useState<number | null>(null)
  const [newHymnTopicId, setNewHymnTopicId] = useState<number | null>(null)
  const [showDeleteHymnPanel, setShowDeleteHymnPanel] = useState(false)
  const [hymnToDelete, setHymnToDelete] = useState<AssignedHymn | null>(null)
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false)
  const [hymnToDeleteConfirm, setHymnToDeleteConfirm] = useState<AssignedHymn | null>(null)

  useEffect(() => {
    onAddPanelChange?.(showAddHymnPanel)
  }, [onAddPanelChange, showAddHymnPanel])

  useEffect(() => () => onAddPanelChange?.(false), [onAddPanelChange])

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
    const fetchHymns = async () => {
      setLoading(true)
      try {
        const data = await apiService.hymn.getHymns()
        setHymns(data)
      } catch (error) {
        console.error("Failed to fetch hymns", error)
      } finally {
        setLoading(false)
      }
    }
    fetchHymns()
  }, [])

  useEffect(() => {
    const fetchCollections = async () => {
      try {
        const data = await apiService.collection.getCollections()
        setCollections(data)
      } catch (error) {
        console.error("Failed to fetch collections", error)
      }
    }
    fetchCollections()
  }, [])

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const data = await apiService.topic.getTopics()
        setTopics(data)
      } catch (error) {
        console.error("Failed to fetch topics", error)
      }
    }
    fetchTopics()
  }, [])

  const handleSelectHymn = useCallback((id: number) => {
    setSelectedHymnId((prevId) => (prevId === id ? null : id))
  }, [])

  const handleUpdateHymn = useCallback(async (id: number, updates: Partial<AssignedHymn>) => {
    try {
      const updatedHymn = await apiService.hymn.updateHymn(id, updates)
      setHymns((currentHymns) => currentHymns.map((h) => (h.id === id ? updatedHymn : h)))
    } catch (error) {
      console.error("Failed to update hymn:", error)
    }
  }, [])

  const handleDeleteHymn = useCallback(async (id: number) => {
    try {
      const hymn = hymns.find(h => h.id === id)
      if (!hymn || !hymn.assignedDate) return

      // Get the agenda for the assigned date
      const agenda = await apiService.agenda.getAgendaByDate(hymn.assignedDate)
      if (!agenda) return

      // Remove the hymn from the agenda
      await apiService.hymn.updateHymn(id, { assignedDate: null, order: null })

      // Update local state
      setHymns((currentHymns) =>
        currentHymns.map((h) =>
          h.id === id ? { ...h, assignedDate: null, order: null } : h
        )
      )
    } catch (error) {
      console.error("Failed to delete hymn assignment:", error)
    }
  }, [hymns])

  const handleMarkAvailableClick = (hymn: AssignedHymn) => {
    setHymnToMarkAvailable(hymn)
    setShowMarkAvailableModal(true)
  }

  const handleMarkAvailableConfirm = async () => {
    if (!hymnToMarkAvailable) return

    try {
      // Usar updateHymn con assignedDate: null para eliminar la asignación
      await apiService.hymn.updateHymn(hymnToMarkAvailable.id, {
        assignedDate: null,
        order: null
      })

      // Recargar hymns desde la API para asegurar sincronización
      const data = await apiService.hymn.getHymns()
      setHymns(data)

      setShowMarkAvailableModal(false)
      setHymnToMarkAvailable(null)
    } catch (error) {
      console.error("Failed to mark hymn as available:", error)
      alert("Error al marcar el himno como disponible")
    }
  }

  const handleMarkAvailableCancel = () => {
    setShowMarkAvailableModal(false)
    setHymnToMarkAvailable(null)
  }

  const handleCreateHymn = async () => {
    if (!newHymnNumber.trim() || !newHymnTitle.trim()) {
      alert("Por favor ingresa el número y título del himno")
      return
    }

    try {
      await apiService.hymn.createHymn({
        number: Number.parseInt(newHymnNumber.trim()),
        title: newHymnTitle.trim(),
        collection_id: newHymnCollectionId,
        topic_id: newHymnTopicId
      })

      const data = await apiService.hymn.getHymns()
      setHymns(data)

      setNewHymnNumber("")
      setNewHymnTitle("")
      setNewHymnCollectionId(null)
      setNewHymnTopicId(null)
      setShowAddHymnPanel(false)
    } catch (error) {
      console.error("Failed to create hymn:", error)
      alert("Error al crear el himno")
    }
  }

  const handleCancelAddHymn = () => {
    setNewHymnNumber("")
    setNewHymnTitle("")
    setNewHymnCollectionId(null)
    setNewHymnTopicId(null)
    setShowAddHymnPanel(false)
  }

  const handleDeleteHymnClick = () => {
    setShowDeleteHymnPanel(true)
  }

  const handleDeleteHymnConfirm = async () => {
    if (!hymnToDeleteConfirm) return

    try {
      await apiService.hymn.deleteHymn(hymnToDeleteConfirm.id)

      const data = await apiService.hymn.getHymns()
      setHymns(data)

      setShowDeleteConfirmModal(false)
      setHymnToDeleteConfirm(null)
      setShowDeleteHymnPanel(false)
    } catch (error) {
      console.error("Failed to delete hymn:", error)
      alert("Error al eliminar el himno")
    }
  }

  const handleDeleteHymnCancel = () => {
    setShowDeleteHymnPanel(false)
    setHymnToDelete(null)
  }

  const handleDeleteConfirmCancel = () => {
    setShowDeleteConfirmModal(false)
    setHymnToDeleteConfirm(null)
  }

  const { unassigned, scheduled, used } = useMemo(() => {
    const d = new Date()
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

    const unassigned = hymns.filter((h) => !h.assignedDate)
    const scheduled = hymns.filter((h) => h.assignedDate && h.assignedDate >= todayStr)
    const used = hymns.filter((h) => h.assignedDate && h.assignedDate < todayStr)

    return { unassigned, scheduled, used }
  }, [hymns])

  const filteredAvailableHymns = useMemo(() => {
    return unassigned
      .filter((hymn) => {
        const matchesSearch =
          hymn.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          hymn.number.toString().includes(searchTerm) ||
          (hymn.topic && hymn.topic.toLowerCase().includes(searchTerm.toLowerCase()))

        const matchesCollection =
          selectedCollectionId === null ||
          hymn.collection_id === selectedCollectionId

        return matchesSearch && matchesCollection
      })
      .sort((a, b) => a.number - b.number)
  }, [unassigned, searchTerm, selectedCollectionId])

  const groupedUsedHymns = useMemo(() => {
    const filteredUsed = used.filter((hymn) => 
      hymn.title.toLowerCase().includes(searchTermUsed.toLowerCase()) ||
      hymn.number.toString().includes(searchTermUsed)
    )
    
    const grouped = filteredUsed.reduce(
      (acc, hymn) => {
        const date = hymn.assignedDate!
        if (!acc[date]) {
          acc[date] = []
        }
        acc[date].push(hymn)
        return acc
      },
      {} as Record<string, AssignedHymn[]>,
    )

    return Object.entries(grouped).sort(([dateA], [dateB]) => new Date(dateB).getTime() - new Date(dateA).getTime())
  }, [used, searchTermUsed])

  const scheduledHymnsGroups = useMemo(() => {
    const grouped = scheduled.reduce(
      (acc, hymn) => {
        const date = hymn.assignedDate!
        if (!acc[date]) {
          acc[date] = []
        }
        acc[date].push(hymn)
        return acc
      },
      {} as Record<string, AssignedHymn[]>,
    )

    return Object.entries(grouped).sort(([dateA], [dateB]) => new Date(dateA).getTime() - new Date(dateB).getTime())
  }, [scheduled])

  const sortHymnsByOrder = (hymns: AssignedHymn[]) => {
    const getOrderIndex = (order: HymnOrder | null) => {
      if (!order) return Number.POSITIVE_INFINITY
      const index = HYMN_ORDERS.indexOf(order)
      return index === -1 ? Number.POSITIVE_INFINITY : index
    }
    return [...hymns].sort((a, b) => getOrderIndex(a.order) - getOrderIndex(b.order))
  }

  const handleDragStart = (e: React.DragEvent, id: number) => {
    setDraggedHymnId(id)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }

  const handleDrop = async (e: React.DragEvent, targetId: number, dateGroup: string) => {
    e.preventDefault()
    if (draggedHymnId === null || draggedHymnId === targetId) return

    const groupHymns = scheduledHymnsGroups.find(([d]) => d === dateGroup)?.[1]
    if (!groupHymns) return

    const currentList = sortHymnsByOrder(groupHymns)
    const dragIndex = currentList.findIndex((h) => h.id === draggedHymnId)
    const targetIndex = currentList.findIndex((h) => h.id === targetId)

    if (dragIndex === -1 || targetIndex === -1) return

    const newList = [...currentList]
    const [item] = newList.splice(dragIndex, 1)
    newList.splice(targetIndex, 0, item)

    const newAllHymns = [...hymns]
    const updates: Promise<AssignedHymn>[] = []

    newList.forEach((h, index) => {
      const newOrder = HYMN_ORDERS[index]
      if (h.order !== newOrder) {
        const globalIndex = newAllHymns.findIndex((gh) => gh.id === h.id)
        if (globalIndex !== -1) {
          newAllHymns[globalIndex] = { ...newAllHymns[globalIndex], order: newOrder }
          updates.push(apiService.hymn.updateHymn(h.id, { order: newOrder }))
        }
      }
    })

    setHymns(newAllHymns)
    setDraggedHymnId(null)
    try {
      await Promise.all(updates)
    } catch (error) {
      console.error("Failed to update hymn order", error)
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
            title="Utilizados"
            isActive={activeTab === "utilizados"}
            onClick={() => setActiveTab("utilizados")}
            fontSizeClass={getFontSizeClass()}
          />
        </div>
      </div>

      <div className="flex-grow flex flex-col overflow-hidden relative">
        {loading ? (
          <p className="text-center text-gray-500 p-4">Cargando...</p>
        ) : activeTab === "disponibles" ? (
          <>
            <div className={`dark:bg-gray-900 absolute inset-0 overflow-y-auto p-4 space-y-6 pb-24 ${getFontSizeClass()}`}>
              {scheduledHymnsGroups.map(([date, hymnsInDate]) => (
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
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 divide-y divide-gray-200">
                    {sortHymnsByOrder(hymnsInDate as AssignedHymn[]).map((hymn) => (
                      <AgendaHymnItem
                        key={hymn.id}
                        hymn={hymn as AssignedHymn}
                        draggable
                        onDragStart={(e) => handleDragStart(e, hymn.id)}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, hymn.id, date)}
                        isDragging={draggedHymnId === hymn.id}
                        onUpdate={handleUpdateHymn}
                        onDelete={handleDeleteHymn}
                        isExpanded={expandedHymnId === hymn.id}
                        onToggleExpand={() => setExpandedHymnId((prev) => (prev === hymn.id ? null : hymn.id))}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {showUnassignedHymns && (
              <>
                <div className="absolute inset-0 bg-black/50 z-40" onClick={() => setShowUnassignedHymns(false)} />
                <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-50 h-[80%] flex flex-col animate-fade-in-up">
{/* Líneas 319-329 modificadas - Header con buscador y chips juntos */}
<div className="p-4 border-b border-gray-100 space-y-3">
  <div className="relative">
    <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
    <input
      type="text"
      placeholder="Buscar por nombre, número o tema"
      className="w-full pl-10 pr-4 py-2 border rounded-lg bg-gray-800 text-white border-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
    />
  </div>
  
  {/* Chips de colecciones - AGREGAR AQUÍ */}
  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
    <button
      onClick={() => setSelectedCollectionId(null)}
      className={`px-3 py-1 rounded-full text-md font-medium whitespace-nowrap ${
        selectedCollectionId === null
          ? 'bg-blue-600 text-white'
          : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
      }`}
    >
      Todos
    </button>
    {collections.map((collection) => (
      <button
        key={collection.id}
        onClick={() => setSelectedCollectionId(collection.id)}
        className={`px-3 py-1 rounded-full text-md whitespace-nowrap ${
          selectedCollectionId === collection.id
            ? 'bg-blue-600 text-white'
            : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
        }`}
      >
        {collection.collection}
      </button>
    ))}
  </div>
</div>

                  <div className="overflow-y-auto p-4 pt-0 space-y-2 flex-1">
                    <div className="pt-4 pb-24">
                      {filteredAvailableHymns.length > 0 ? (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 divide-y divide-gray-200">
                          {filteredAvailableHymns.map((hymn) => (
                            <EditableHymnItem
                              key={hymn.id}
                              hymn={hymn}
                              onUpdate={handleUpdateHymn}
                              isSelected={selectedHymnId === hymn.id}
                              onSelect={() => handleSelectHymn(hymn.id)}
                            />
                          ))}
                        </div>
                      ) : (
                        <p className="text-center text-gray-500">No hay himnos disponibles.</p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        ) : (
          <div className={`dark:bg-gray-800 overflow-y-auto p-4 space-y-1 flex-1 ${getFontSizeClass()}`}>

          <div className="mb-4">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por título o número"
                className="w-full pl-10 pr-4 py-2 border rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-white border-gray-300 dark:border-gray-700 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                value={searchTermUsed}
                onChange={(e) => setSearchTermUsed(e.target.value)}
              />
            </div>
          </div>

            {groupedUsedHymns.map(([date, hymnsInDate]) => (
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
                  {sortHymnsByOrder(hymnsInDate as AssignedHymn[]).map((hymn) => (
                    <div
                      key={hymn.id}
                      className="p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      onClick={() => handleMarkAvailableClick(hymn as AssignedHymn)}
                    >
                      <HymnItemContent hymn={hymn as AssignedHymn} fontSizeClass={getFontSizeClass()} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        {activeTab === "disponibles" && !showUnassignedHymns && (
          <>
            {isCatalogAdmin && (
              <>
                <button
                  onClick={() => setShowAddHymnPanel(true)}
                  className="absolute bottom-48 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-20"
                  aria-label="Agregar nuevo himno"
                  title="Agregar nuevo himno"
                >
                  <PlusIcon className="w-6 h-6" />
                </button>
                <button
                  onClick={() => handleDeleteHymnClick()}
                  className="absolute bottom-32 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-20"
                  aria-label="Eliminar himno"
                  title="Eliminar himno"
                >
                  <TrashIcon className="w-6 h-6" />
                </button>
              </>
            )}
            <button
              onClick={() => setShowUnassignedHymns(true)}
              className="absolute bottom-16 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-20"
              aria-label="Mostrar himnos sin asignar"
              title="Asignar himno"
            >
              <CheckIcon className="w-6 h-6" />
            </button>
          </>
        )}
        {activeTab === "disponibles" && showUnassignedHymns && (
          <button
            onClick={() => setShowUnassignedHymns(false)}
            className="absolute bottom-16 right-6 bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform z-[60] text-sm font-medium"
            aria-label="Ocultar himnos sin asignar"
          >
            Ocultar
          </button>
        )}

        {showAddHymnPanel && isCatalogAdmin && (
          <>
            <div className="absolute inset-0 bg-black/50 z-40" onClick={handleCancelAddHymn} />
            <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 rounded-t-3xl shadow-2xl z-50 max-h-[85dvh] flex flex-col overflow-hidden animate-fade-in-up">
              <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                <h3 className={`text-lg font-semibold text-gray-800 dark:text-white ${getFontSizeClass()}`}>
                  Agregar nuevo himno
                </h3>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
                <div>
                  <label className={`block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 ${getFontSizeClass()}`}>
                    Número
                  </label>
                  <input
                    type="number"
                    value={newHymnNumber}
                    onChange={(e) => setNewHymnNumber(e.target.value)}
                    placeholder="Número del himno"
                    className={`w-full p-3 border rounded-lg bg-gray-800 text-white border-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none ${getFontSizeClass()}`}
                    autoFocus
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 ${getFontSizeClass()}`}>
                    Título
                  </label>
                  <input
                    type="text"
                    value={newHymnTitle}
                    onChange={(e) => setNewHymnTitle(e.target.value)}
                    placeholder="Título del himno"
                    className={`w-full p-3 border rounded-lg bg-gray-800 text-white border-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:outline-none ${getFontSizeClass()}`}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 ${getFontSizeClass()}`}>
                    Colección
                  </label>
                  <select
                    value={newHymnCollectionId || ""}
                    onChange={(e) => setNewHymnCollectionId(e.target.value ? Number.parseInt(e.target.value) : null)}
                    className={`w-full p-3 border rounded-lg bg-gray-800 text-white border-gray-800 appearance-none focus:ring-2 focus:ring-green-500 focus:outline-none ${getFontSizeClass()}`}
                  >
                    <option value="">Seleccionar colección</option>
                    {collections.map((collection) => (
                      <option key={collection.id} value={collection.id}>
                        {collection.collection}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={`block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 ${getFontSizeClass()}`}>
                    Tema (opcional)
                  </label>
                  <select
                    value={newHymnTopicId || ""}
                    onChange={(e) => setNewHymnTopicId(e.target.value ? Number.parseInt(e.target.value) : null)}
                    className={`w-full p-3 border rounded-lg bg-gray-800 text-white border-gray-800 appearance-none focus:ring-2 focus:ring-green-500 focus:outline-none ${getFontSizeClass()}`}
                  >
                    <option value="">Seleccionar tema</option>
                    {topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.topic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 border-t border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <button
                  onClick={handleCancelAddHymn}
                  className="flex-1 px-4 py-3 bg-gray-300 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg font-medium hover:bg-gray-400 dark:hover:bg-gray-600 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreateHymn}
                  className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
                >
                  Agregar
                </button>
              </div>
            </div>
          </>
        )}

        {showDeleteHymnPanel && isCatalogAdmin && (
          <>
            <div className="absolute inset-0 bg-black/50 z-40" onClick={handleDeleteHymnCancel} />
            <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-800 rounded-t-3xl shadow-2xl z-50 max-h-[80%] flex flex-col animate-fade-in-up">
              <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                <h3 className={`text-lg font-semibold text-gray-800 dark:text-white ${getFontSizeClass()}`}>
                  Eliminar himno
                </h3>
              </div>
              <div className="p-4">
                <p className={`text-sm text-gray-600 dark:text-gray-400 mb-4 ${getFontSizeClass()}`}>
                  Selecciona el himno que deseas eliminar de la base de datos:
                </p>
                <div className="overflow-y-auto max-h-[400px] space-y-2">
                  {hymns.length > 0 ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
                      {hymns.map((hymn) => (
                        <div
                          key={hymn.id}
                          className="p-3 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                        >
                          <HymnItemContent
                            hymn={hymn}
                            showIcon={false}
                            fontSizeClass={getFontSizeClass()}
                          />
                          <button
                            onClick={() => {
                              setHymnToDeleteConfirm(hymn)
                              setShowDeleteConfirmModal(true)
                            }}
                            className="ml-3 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                            aria-label={`Eliminar ${hymn.title}`}
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500">No hay himnos disponibles.</p>
                  )}
                </div>
                <div className="mt-4">
                  <button
                    onClick={handleDeleteHymnCancel}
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
      <ConfirmModal
        isOpen={showMarkAvailableModal}
        title="Marcar como disponible"
        message={`¿Deseas marcar el himno "${hymnToMarkAvailable?.title}" como disponible?`}
        onConfirm={handleMarkAvailableConfirm}
        onCancel={handleMarkAvailableCancel}
        confirmText="Marcar disponible"
        cancelText="Cancelar"
      />
      <ConfirmModal
        isOpen={showDeleteConfirmModal && isCatalogAdmin}
        title="Eliminar himno"
        message={`¿Estás seguro de que deseas eliminar el himno ${hymnToDeleteConfirm?.number} - ${hymnToDeleteConfirm?.title} de la base de datos? Esta acción no se puede deshacer.`}
        onConfirm={handleDeleteHymnConfirm}
        onCancel={handleDeleteConfirmCancel}
        confirmText="Eliminar"
        cancelText="Cancelar"
      />
    </div>
  )
}

const HymnItemContent: React.FC<{ hymn: AssignedHymn; showIcon?: boolean; fontSizeClass?: string }> = ({ hymn, showIcon = true, fontSizeClass = "" }) => (
  <div className="flex items-center space-x-3">
    {showIcon && (
      <div className="bg-gray-200 dark:bg-gray-700 rounded p-2 flex-shrink-0">
        <MusicNoteIcon className="w-6 h-6 text-gray-600 dark:text-gray-300" />
      </div>
    )}
    <div className="flex-grow">
      <p className={`font-bold text-gray-800 dark:text-white ${fontSizeClass}`}>
        {hymn.number} - {hymn.title}
      </p>
      {hymn.order && <p className={`text-sm text-gray-500 dark:text-gray-400 ${fontSizeClass}`}>{hymn.order}</p>}
    </div>
  </div>
)

interface EditableHymnItemProps {
  hymn: AssignedHymn
  onUpdate: (id: number, updates: Partial<AssignedHymn>) => void
  isSelected: boolean
  onSelect: () => void
}

const EditableHymnItem: React.FC<EditableHymnItemProps> = ({ hymn, onUpdate, isSelected, onSelect }) => {
  const { fontSize } = usePreferences()
  
  // Local state for form fields
  const [localOrder, setLocalOrder] = useState(hymn.order || "")

  // Sync local state when hymn prop changes
  useEffect(() => {
    setLocalOrder(hymn.order || "")
  }, [hymn.order])

  // Debounced update function using custom hook
  const debouncedUpdate = useDebounce((id: number, updates: Partial<AssignedHymn>) => {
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
    onUpdate(hymn.id, {
      assignedDate: date ? date.toISOString().split('T')[0] : null,
      order: hymn.order
    })
  }

  const handleOrderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    setLocalOrder(value)
    // Guardar orden junto con la fecha actual
    debouncedUpdate(hymn.id, {
      order: (value as HymnOrder) || null,
      assignedDate: hymn.assignedDate
    })
  }

  return (
    <div className="p-3">
      <div onClick={onSelect} className="cursor-pointer">
        <HymnItemContent hymn={hymn} showIcon={false} fontSizeClass={getFontSizeClass()} />
      </div>
      {isSelected && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <DatePicker
            selected={hymn.assignedDate ? new Date(hymn.assignedDate) : null}
            onChange={handleDateChange}
            disabled={!hymn.order}
            className={`text-sm p-2 border rounded-md bg-gray-500 text-white border-gray-500 disabled:opacity-50 disabled:cursor-not-allowed w-full ${getFontSizeClass()}`}
            dateFormat="yyyy-MM-dd"
            placeholderText="Seleccionar fecha"
            isClearable
            showMonthDropdown
            showYearDropdown
            dropdownMode="select"
          />
          <select
            className={`text-sm p-2 border rounded-md bg-gray-500 text-white border-gray-500 ${getFontSizeClass()}`}
            value={localOrder}
            onChange={handleOrderChange}
          >
            <option value="">Seleccionar orden</option>
            {HYMN_ORDERS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}
