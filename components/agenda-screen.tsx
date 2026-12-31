"use client"

import type React from "react"
import { useState, useEffect, useMemo } from "react"
import { type Hymn, type Speaker, type SpeakerOrder, HYMN_ORDERS, type Agenda, type AgendaWithLeaders, type Leader, type AssignedSpeaker, type AssignedHymn, type HymnCollection } from "../types"
import { apiService } from "../services/apiService"
import { appSettingsService } from "../services/appSettingsService"
import { CalendarIcon, SearchIcon, PlusIcon, ChevronDownIcon, TrashIcon } from "./icons"
import { AgendaSpeakerItem, AgendaHymnItem } from "./agenda-items"
import { InvitationLetterPrint, useInvitationPrint } from "./invitation-letter"
import { usePreferences } from "../lib/preferences-context"
import { ConfirmModal } from "./confirm-modal"

const AGENDA_TYPES = ["Reunión sacramental", "Servicio bautismal", "Conferencia", "Noche de hogar"] as const

const isPastAgendaDate = (date: string) => {
  const agendaDate = new Date(`${date}T00:00:00`)
  if (Number.isNaN(agendaDate.getTime())) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return agendaDate < today
}

const pickAllowedValue = (value: string | null | undefined, options: readonly string[]) =>
  value && options.includes(value) ? value : ""

const pickLeaderId = (leaderId: number | null | undefined) => leaderId || null

const getAgendaLeaderRoleLabel = (role: string | null, unitType: AgendaWithLeaders["unit_type"]) => {
  switch (role) {
    case "unit_presiding":
      return unitType === "barrio" ? "Obispo" : "Presidente"
    case "unit_first_counsellor":
      return "1° Cons."
    case "unit_second_counsellor":
      return "2° Cons."
    case "stake_president":
      return "Pte. de estaca"
    case "stake_first_counsellor":
      return "1° Cons. de estaca"
    case "stake_second_counsellor":
      return "2° Cons. de estaca"
    default:
      return null
  }
}

const formatAgendaListLeader = (leader: Leader | undefined, agenda: AgendaWithLeaders) => {
  if (!leader?.name) return null

  const roleLabel = getAgendaLeaderRoleLabel(leader.role, agenda.unit_type)
  const isRelieved = Boolean(leader.relieved_at && agenda.date <= leader.relieved_at)
  const annotations = [roleLabel, isRelieved ? "Relevado" : null].filter(Boolean)

  return `${leader.name}${annotations.length ? ` (${annotations.join(", ")})` : ""}`
}

const LabeledSelect: React.FC<{
  id: string
  label: string
  value: string
  options: readonly string[]
  onChange: (value: string) => void
  disabled?: boolean
  fontSizeClass?: string
}> = ({ id, label, value, options, onChange, disabled = false, fontSizeClass = "" }) => (
  <label
    htmlFor={id}
    className="block w-full rounded-2xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500"
  >
    <span className={`block text-sm font-semibold text-gray-900 dark:text-white ${fontSizeClass}`}>{label}</span>
    <div className="relative mt-0.5">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={`w-full appearance-none bg-transparent pr-6 text-base focus:outline-none ${fontSizeClass} ${
          value ? "text-gray-900 dark:text-white" : "text-gray-400 dark:text-gray-500"
        } disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <option value=""></option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
    </div>
  </label>
)

const LeaderSelect: React.FC<{
  id: string
  label: string
  value: number | null
  leaders: Leader[]
  onChange: (value: number | null) => void
  disabled?: boolean
  fontSizeClass?: string
}> = ({ id, label, value, leaders, onChange, disabled = false, fontSizeClass = "" }) => (
  <label
    htmlFor={id}
    className="block w-full rounded-2xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500"
  >
    <span className={`block text-sm font-semibold text-gray-900 dark:text-white ${fontSizeClass}`}>{label}</span>
    <div className="relative mt-0.5">
      <select
        id={id}
        value={value || ""}
        onChange={(e) => onChange(e.target.value ? Number.parseInt(e.target.value) : null)}
        disabled={disabled}
        className={`w-full appearance-none bg-transparent pr-6 text-base focus:outline-none ${fontSizeClass} ${
          value ? "text-gray-900 dark:text-white" : "text-gray-400 dark:text-gray-500"
        } disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <option value="">Seleccionar</option>
        {leaders.map((leader) => (
          <option key={leader.id} value={leader.id}>
            {leader.name} 
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
    </div>
  </label>
)

const LeaderDisplay: React.FC<{
  label: string
  leader?: Leader
  agendaDate: string
  unitType: AgendaWithLeaders["unit_type"]
  fontSizeClass?: string
}> = ({
  label,
  leader,
  agendaDate,
  unitType,
  fontSizeClass = "",
}) => {
  const isRelievedForAgenda = Boolean(leader?.relieved_at && agendaDate >= leader.relieved_at)
  const roleLabel = leader?.role ? getAgendaLeaderRoleLabel(leader.role, unitType) : null

  return (
    <div className="block w-full">
      <span className={`block text-sm font-semibold text-gray-900 dark:text-white ${fontSizeClass}`}>{label}</span>
      <span className={`mt-0.5 block text-base ${fontSizeClass} ${leader?.name ? "text-gray-900 dark:text-white" : "text-gray-400 dark:text-gray-500"}`}>
        {leader?.name ? `${leader.name}${roleLabel ? ` (${roleLabel})` : ""}` : "Sin asignar"}
      </span>
      {isRelievedForAgenda && (
        <span className={`mt-1 inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300 ${fontSizeClass}`}>
          Relevado
        </span>
      )}
    </div>
  )
}

const AgendaCreationForm: React.FC<{ existingAgenda?: AgendaWithLeaders; onCancel?: () => void }> = ({ existingAgenda, onCancel }) => {
  const { fontSize, unitType } = usePreferences()
  const { invitation, printInvitation, clearInvitation } = useInvitationPrint()
  const isReadOnly = Boolean(existingAgenda && isPastAgendaDate(existingAgenda.date))
  const [selectedDate, setSelectedDate] = useState(existingAgenda?.date || "")
  const [allSpeakers, setAllSpeakers] = useState<AssignedSpeaker[]>([])
  const [allHymns, setAllHymns] = useState<AssignedHymn[]>([])
  const [assignedSpeakers, setAssignedSpeakers] = useState<AssignedSpeaker[]>([])
  const [assignedHymns, setAssignedHymns] = useState<AssignedHymn[]>([])
  const [loading, setLoading] = useState(false)
  const [sheetType, setSheetType] = useState<"speakers" | "hymns" | null>(null)
  const [sheetSearchTerm, setSheetSearchTerm] = useState("")
  const [draggedSpeakerId, setDraggedSpeakerId] = useState<number | null>(null)
  const [draggedHymnId, setDraggedHymnId] = useState<number | null>(null)
  const [expandedSpeakerId, setExpandedSpeakerId] = useState<number | null>(null)
  const [expandedHymnId, setExpandedHymnId] = useState<number | null>(null)
  const [meetingType, setMeetingType] = useState(pickAllowedValue(existingAgenda?.meeting_type, AGENDA_TYPES))
  const [leaders, setLeaders] = useState<Leader[]>([])
  const [conductingId, setConductingId] = useState<number | null>(existingAgenda?.conducting_id || null)
  const [presidingId, setPresidingId] = useState<number | null>(existingAgenda?.presiding_id || null)
  const [asuntosBarrio, setAsuntosBarrio] = useState(existingAgenda?.asuntos_barrio || false)
  const [asuntosEstaca, setAsuntosEstaca] = useState(existingAgenda?.asuntos_estaca || false)
  const [domingoTestimonios, setDomingoTestimonios] = useState(existingAgenda?.domingo_testimonios || false)
  const [collections, setCollections] = useState<HymnCollection[]>([])
  const [selectedCollectionId, setSelectedCollectionId] = useState<number | null>(null)
  const [barrioName, setBarrioName] = useState("")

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
    const fetchData = async () => {
      setLoading(true)
      try {
        const [speakersData, hymnsData, leadersData, collectionsData] = await Promise.all([
          apiService.speaker.getSpeakers(),
          apiService.hymn.getHymns(),
          apiService.leader.getLeaders(),
          apiService.collection.getCollections()
        ])
        setAllSpeakers(speakersData)
        setAllHymns(hymnsData)
        setLeaders(leadersData)
        setCollections(collectionsData)
      } catch (error) {
        console.error("Failed to fetch data", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    if (!isReadOnly) return

    let isActive = true
    const fetchBarrioName = async () => {
      try {
        const settings = await appSettingsService.getSettings()
        if (isActive) setBarrioName(settings?.barrio_name?.trim() || "")
      } catch (error) {
        console.error("Failed to fetch barrio name", error)
      }
    }

    void fetchBarrioName()
    return () => {
      isActive = false
    }
  }, [isReadOnly])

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
        .filter((h) => {
          const matchesSearch =
            h.title.toLowerCase().includes(sheetSearchTerm.toLowerCase()) ||
            h.number.toString().includes(sheetSearchTerm) ||
            (h.topic && h.topic.toLowerCase().includes(sheetSearchTerm.toLowerCase()))

          const matchesCollection =
            selectedCollectionId === null ||
            h.collection_id === selectedCollectionId

          return matchesSearch && matchesCollection
        })
        .sort((a, b) => a.number - b.number)
    }
    return []
  }, [sheetType, availableSpeakers, availableHymns, sheetSearchTerm, selectedCollectionId])

  const handleAssign = async (item: AssignedSpeaker | AssignedHymn) => {
    if (isReadOnly) return
    if (!selectedDate) {
      alert("Por favor selecciona una fecha primero.")
      return
    }

    if (sheetType === "speakers") {
      const s = item as AssignedSpeaker
      const updated = await apiService.speaker.updateSpeaker(s.id, { assignedDate: selectedDate, order: 1, topic: null, link: null })
      setAllSpeakers((prev) => prev.map((p) => (p.id === s.id ? updated : p)))
      // Actualizar asignaciones
      setAssignedSpeakers((prev) => [...prev, updated])
    } else {
      const h = item as AssignedHymn
      const updated = await apiService.hymn.updateHymn(h.id, { assignedDate: selectedDate, order: null })
      setAllHymns((prev) => prev.map((p) => (p.id === h.id ? updated : p)))
      // Actualizar asignaciones
      setAssignedHymns((prev) => [...prev, updated])
    }
    setSheetType(null)
    setSheetSearchTerm("")
  }

  const handleUpdateSpeaker = async (id: number, updates: Partial<AssignedSpeaker>) => {
    if (isReadOnly) return
    setAllSpeakers((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)))
    try {
      await apiService.speaker.updateSpeaker(id, updates)
    } catch (error) {
      console.error("Failed to update speaker", error)
    }
  }

  const handleSaveSpeakerTopic = async (id: number, topic: string | null) => {
    if (isReadOnly) return
    const updatedSpeaker = await apiService.speaker.updateSpeaker(id, { topic })
    setAllSpeakers((prev) => prev.map((speaker) => (speaker.id === id ? updatedSpeaker : speaker)))
    setAssignedSpeakers((prev) => prev.map((speaker) => (speaker.id === id ? updatedSpeaker : speaker)))
  }

  const handleUpdateHymn = async (id: number, updates: Partial<AssignedHymn>) => {
    if (isReadOnly) return
    setAllHymns((prev) => prev.map((h) => (h.id === id ? { ...h, ...updates } : h)))
    try {
      await apiService.hymn.updateHymn(id, updates)
    } catch (error) {
      console.error("Failed to update hymn", error)
    }
  }

  const handleSaveHymnOrder = async (id: number, order: AssignedHymn["order"]) => {
    if (isReadOnly) return
    const updatedHymn = await apiService.hymn.updateHymn(id, { order })
    setAllHymns((prev) => prev.map((hymn) => (hymn.id === id ? updatedHymn : hymn)))
    setAssignedHymns((prev) => prev.map((hymn) => (hymn.id === id ? updatedHymn : hymn)))
  }

  const handleDeleteSpeakerAssignment = async (id: number) => {
    if (isReadOnly) return
    try {
      await apiService.speaker.updateSpeaker(id, { 
        assignedDate: null, 
        order: null, 
        topic: null, 
        link: null 
      })
      setAssignedSpeakers((prev) => prev.filter((s) => s.id !== id))
      setAllSpeakers((prev) => prev.map((s) => 
        s.id === id ? { ...s, assignedDate: null, order: null, topic: null, link: null } : s
      ))
    } catch (error) {
      console.error("Failed to delete speaker assignment", error)
      alert("Error al eliminar la asignación del discursante")
    }
  }  

  const handleDeleteHymnAssignment = async (id: number) => {
    if (isReadOnly) return
    try {
      await apiService.hymn.updateHymn(id, { 
        assignedDate: null, 
        order: null 
      })
      setAssignedHymns((prev) => prev.filter((h) => h.id !== id))
      setAllHymns((prev) => prev.map((h) => 
        h.id === id ? { ...h, assignedDate: null, order: null } : h
      ))
    } catch (error) {
      console.error("Failed to delete hymn assignment", error)
      alert("Error al eliminar la asignación del himno")
    }
  }

  const handleDragStart = (e: React.DragEvent, id: number) => {
    if (isReadOnly) return
    setDraggedSpeakerId(id)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleHymnDragStart = (e: React.DragEvent, id: number) => {
    if (isReadOnly) return
    setDraggedHymnId(id)
    e.dataTransfer.effectAllowed = "move"
  }

  const handleDragOver = (e: React.DragEvent) => {
    if (isReadOnly) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
  }

  const handleDrop = async (e: React.DragEvent, targetId: number) => {
    e.preventDefault()
    if (isReadOnly) return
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
      currentList[index] = { ...s, order: newOrder }
      if (s.order !== newOrder) {
        const globalIndex = newAllSpeakers.findIndex((as) => as.id === s.id)
        if (globalIndex !== -1) {
          newAllSpeakers[globalIndex] = { ...newAllSpeakers[globalIndex], order: newOrder }
          updates.push(apiService.speaker.updateSpeaker(s.id, { order: newOrder }))
        }
      }
    })

    setAllSpeakers(newAllSpeakers)
    setAssignedSpeakers(currentList)
    setDraggedSpeakerId(null)

    try {
      await Promise.all(updates)
    } catch (error) {
      console.error("Failed to update speaker order", error)
    }
  }

  const handleHymnDrop = async (e: React.DragEvent, targetId: number) => {
    e.preventDefault()
    if (isReadOnly) return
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
        currentList[index] = { ...h, order: newOrder }
      }
    })

    setAllHymns(newAllHymns)
    setAssignedHymns(currentList)
    setDraggedHymnId(null)
    try {
      await Promise.all(updates)
    } catch (error) {
      console.error("Failed to update hymn order", error)
    }
  }

  const CheckboxItem: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }> = ({ label, checked, onChange, disabled = false }) => (
    <div className="flex items-center">
      <input
        id={`agenda-${label}`}
        name={label}
        type="checkbox"
        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <label htmlFor={`agenda-${label}`} className="ml-2 block text-md text-gray-700 dark:text-gray-300">
        {label}
      </label>
    </div>
  )

  const SpeakerItemContent: React.FC<{ speaker: AssignedSpeaker; showIcon?: boolean; showTopic?: boolean }> = ({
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

  const HymnItemContent: React.FC<{ hymn: AssignedHymn; showIcon?: boolean }> = ({ hymn, showIcon = true }) => (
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
    <div className="relative flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
      <div className={`min-h-0 flex-1 space-y-4 overflow-y-auto p-4 pb-8 ${getFontSizeClass()}`}>
        {isReadOnly && existingAgenda ? (
          <div className={`w-full text-center font-semibold text-gray-800 dark:text-white ${getFontSizeClass()}`}>
            {`${existingAgenda.meeting_type || "Agenda"}, barrio ${barrioName || "sin nombre"}, ${new Date(`${existingAgenda.date}T00:00:00`).toLocaleDateString("es-ES", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}`}
          </div>
        ) : (
          <>
            <div className="relative">
              <div className="w-full px-3 py-2 text-gray-500 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500">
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

            <LabeledSelect
              id="agenda-meeting-type"
              label="Tipo de agenda"
              value={meetingType}
              options={AGENDA_TYPES}
              onChange={setMeetingType}
              fontSizeClass={getFontSizeClass()}
            />
          </>
        )}

        <div className="space-y-2">
          {isReadOnly && existingAgenda ? (
            <>
              <LeaderDisplay
                label="Dirigió"
                leader={existingAgenda.conducting_leader}
                agendaDate={existingAgenda.date}
                unitType={existingAgenda.unit_type}
                fontSizeClass={getFontSizeClass()}
              />
              <LeaderDisplay
                label="Presidió"
                leader={existingAgenda.presiding_leader}
                agendaDate={existingAgenda.date}
                unitType={existingAgenda.unit_type}
                fontSizeClass={getFontSizeClass()}
              />
            </>
          ) : (
            <>
              <LeaderSelect
                id="agenda-conducting"
                label="Dirige"
                value={conductingId}
                leaders={leaders}
                onChange={setConductingId}
                fontSizeClass={getFontSizeClass()}
              />
              <LeaderSelect
                id="agenda-presiding"
                label="Preside"
                value={presidingId}
                leaders={leaders}
                onChange={setPresidingId}
                fontSizeClass={getFontSizeClass()}
              />
            </>
          )}
        </div>

        <div className="space-y-2 py-3">
          <CheckboxItem label="Asuntos de barrio" checked={asuntosBarrio} onChange={setAsuntosBarrio} disabled={isReadOnly} />
          <CheckboxItem label="Asuntos de estaca" checked={asuntosEstaca} onChange={setAsuntosEstaca} disabled={isReadOnly} />
          <CheckboxItem label="Domingo de testimonios" checked={domingoTestimonios} onChange={setDomingoTestimonios} disabled={isReadOnly} />
        </div>

        {!domingoTestimonios && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className={`text-xl font-semibold text-gray-800 dark:text-gray-300 ${getFontSizeClass()}`}>Discursantes:</h2>
              {existingAgenda && !isReadOnly && (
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
              )}
            </div>
            <div className="space-y-2">
              {loading ? (
                <p className="text-sm text-gray-500">Buscando...</p>
              ) : sortedAssignedSpeakers.length > 0 ? (
                sortedAssignedSpeakers.map((speaker) => (
                  <AgendaSpeakerItem
                    key={speaker.id}
                    speaker={speaker}
                    draggable={!isReadOnly}
                    onDragStart={(e) => handleDragStart(e, speaker.id)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, speaker.id)}
                    isDragging={draggedSpeakerId === speaker.id}
                    readOnly={isReadOnly}
                    onUpdate={handleUpdateSpeaker}
                    onSaveTopicOnBlur={handleSaveSpeakerTopic}
                    onDelete={handleDeleteSpeakerAssignment}
                    onPrintInvitation={printInvitation}
                    isExpanded={expandedSpeakerId === speaker.id}
                    onToggleExpand={() => setExpandedSpeakerId((prev) => (prev === speaker.id ? null : speaker.id))}
                  />
                ))
              ) : (
                selectedDate && <p className={`text-lg text-gray-500 ${getFontSizeClass()}`}>No hay discursantes asignados.</p>
              )}
            </div>
          </div>
        )}

        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className={`text-xl font-semibold text-gray-800 dark:text-gray-300 ${getFontSizeClass()}`}>Himnos:</h2>
            {existingAgenda && !isReadOnly && (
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
            )}
          </div>
          <div className="space-y-2">
            {loading ? (
              <p className="text-sm text-gray-500">Buscando...</p>
            ) : sortedAssignedHymns.length > 0 ? (
              sortedAssignedHymns.map((hymn) => (
                <AgendaHymnItem
                  key={hymn.id}
                  hymn={hymn}
                  draggable={!isReadOnly}
                  onDragStart={(e) => handleHymnDragStart(e, hymn.id)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleHymnDrop(e, hymn.id)}
                  isDragging={draggedHymnId === hymn.id}
                  readOnly={isReadOnly}
                  onUpdate={handleUpdateHymn}
                  onSaveOrderOnBlur={handleSaveHymnOrder}
                  onDelete={handleDeleteHymnAssignment}
                  isExpanded={expandedHymnId === hymn.id}
                  onToggleExpand={() => setExpandedHymnId((prev) => (prev === hymn.id ? null : hymn.id))}
                />
              ))
            ) : (
              selectedDate && <p className={`text-lg text-gray-500 ${getFontSizeClass()}`}>No hay himnos asignados.</p>
            )}
          </div>
        </div>

      </div>
      <div className="z-10 flex shrink-0 gap-2 border-t border-gray-200 bg-gray-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] dark:border-gray-700 dark:bg-gray-900">
          {onCancel && (
            <button
              onClick={onCancel}
              className="flex-1 bg-gray-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-gray-700 active:scale-95 transition-transform flex items-center justify-center space-x-2 text-lg"
            >
              <span className={getFontSizeClass()}>{isReadOnly ? "Volver" : "Cancelar"}</span>
            </button>
          )}
          {!isReadOnly && <button
            onClick={async () => {
              if (!selectedDate) {
                alert("Por favor selecciona una fecha primero.")
                return
              }
              
              try {
                setLoading(true)
                const agendaData = {
                  date: selectedDate,
                  conducting_id: conductingId,
                  presiding_id: presidingId,
                  meeting_type: meetingType || null,
                  unit_type: unitType,
                  asuntos_barrio: asuntosBarrio,
                  asuntos_estaca: asuntosEstaca,
                  domingo_testimonios: domingoTestimonios
                }
                
                if (existingAgenda) {
                  await apiService.agenda.updateAgenda(existingAgenda.id, agendaData)
                } else {
                  await apiService.agenda.createAgenda(agendaData)
                }
                
                if (onCancel) {
                  onCancel()
                }
              } catch (error) {
                console.error("Failed to save agenda", error)
                alert("Error al guardar la agenda")
              } finally {
                setLoading(false)
              }
            }}
            className="flex-1 bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform flex items-center justify-center space-x-2 text-lg"
          >
            <PlusIcon className="w-5 h-5" />
            <span className={getFontSizeClass()}>{existingAgenda ? "Guardar" : "Añadir"}</span>
          </button>}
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
            <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-50 h-[80%] flex flex-col animate-fade-in-up">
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

              <div className="p-4 pt-2">
                <div className="relative">
                  <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder={sheetType === "speakers" ? "Buscar por nombre" : "Buscar por nombre, número o tema"}
                    className="w-full pl-10 pr-4 py-2 border rounded-lg bg-gray-800 text-white border-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    value={sheetSearchTerm}
                    onChange={(e) => setSheetSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              {sheetType === "hymns" && (
                <div className="flex gap-2 overflow-x-auto pb-2 px-4 scrollbar-hide">
                  <button
                    onClick={() => setSelectedCollectionId(null)}
                    className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${
                      selectedCollectionId === null
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                    }`}
                  >
                    Todas
                  </button>
                  {collections.map((collection) => (
                    <button
                      key={collection.id}
                      onClick={() => setSelectedCollectionId(collection.id)}
                      className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${
                        selectedCollectionId === collection.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {collection.collection}
                    </button>
                  ))}
                </div>
              )}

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
                            <SpeakerItemContent speaker={item as AssignedSpeaker} showIcon={false} showTopic={false} />
                          ) : (
                            <HymnItemContent hymn={item as AssignedHymn} showIcon={true} />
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
      <InvitationLetterPrint invitation={invitation} onPrintComplete={clearInvitation} />
    </div>
  )
}

const AgendaListItem: React.FC<{ agenda: AgendaWithLeaders; onClick: () => void; onDelete: () => void }> = ({ agenda, onClick, onDelete }) => {
  const { fontSize } = usePreferences()
  const dateObj = new Date(agenda.date + "T00:00:00")
  const isPastDate = isPastAgendaDate(agenda.date)
  
  const dayName = dateObj.toLocaleDateString("es-ES", { weekday: "long" })
  const formattedDate = `${dateObj.getFullYear()} ${dateObj.toLocaleDateString("es-ES", { month: "short" })} ${dateObj.getDate()}, ${dayName.charAt(0).toUpperCase() + dayName.slice(1)}`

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

  const conductingLeaderSummary = formatAgendaListLeader(agenda.conducting_leader, agenda)
  const details = [
    agenda.meeting_type,
    conductingLeaderSummary && `${isPastDate ? "Dirigió" : "Dirige"}: ${conductingLeaderSummary}`,
  ]
    .filter(Boolean)
    .map((item) => `• ${item}`)
    .join("\n")

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setShowDeleteModal(true)
  }

  const handleDeleteConfirm = () => {
    setShowDeleteModal(false)
    setIsDeleting(true)
    setTimeout(() => {
      onDelete()
    }, 300) // Wait for fade out animation
  }

  const handleDeleteCancel = () => {
    setShowDeleteModal(false)
  }    

  return (
    <>
      <div
        onClick={onClick}
        className={`flex items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-all mb-3 ${isDeleting ? "opacity-0 transition-opacity duration-300" : ""}`}
      >
        <div className="flex flex-col items-center mr-4">
          <div className="bg-gray-200 dark:bg-gray-700 rounded p-2 flex-shrink-0">
            <CalendarIcon className="w-6 h-6 text-gray-600 dark:text-gray-300" />
          </div>
          <button
            onClick={(e) => handleDeleteClick(e)}
            className="mt-2 text-gray-400 hover:text-red-500 transition-colors"
            aria-label="Eliminar agenda"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-grow">
          <p className="font-bold text-gray-800 dark:text-white capitalize">{formattedDate}</p>
          {details && <p className={`text-sm text-gray-500 dark:text-gray-400 whitespace-pre-line ${getFontSizeClass()}`}>{details}</p>}
        </div>
      </div>
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Eliminar agenda"
        message={`¿Estás seguro de que quieres eliminar la agenda del ${formattedDate}?`}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
        confirmText="Eliminar"
        cancelText="Cancelar"
      />
    </>
  )
}

export const AgendaScreen: React.FC<{ onEditingChange?: (isEditing: boolean) => void }> = ({ onEditingChange }) => {
  const { fontSize } = usePreferences()
  const [isCreating, setIsCreating] = useState(false)
  const [editingAgenda, setEditingAgenda] = useState<AgendaWithLeaders | null>(null)
  const [agendas, setAgendas] = useState<AgendaWithLeaders[]>([])
  const [loading, setLoading] = useState(true)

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
    const fetchAgendas = async () => {
      setLoading(true)
      try {
        const data = await apiService.agenda.getAgendas()
        // Ordenar por más recientes primero
        const sorted = data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        setAgendas(sorted)
      } catch (error) {
        console.error("Failed to fetch agendas", error)
      } finally {
        setLoading(false)
      }
    }
    fetchAgendas()
  }, [])

    const handleAutoGenerate = async () => {
    try {
      setLoading(true)
      const result = await fetch('/api/auto-generate-agenda', {
        method: 'GET'
      })
      const data = await result.json()
      alert(data.message)
      if (data.success) {
        // Recargar las agendas
        const agendasData = await apiService.agenda.getAgendas()
        const sorted = agendasData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        setAgendas(sorted)
      }
    } catch (error) {
      alert('Error al generar agenda automáticamente')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    onEditingChange?.(isCreating || editingAgenda !== null)
  }, [isCreating, editingAgenda, onEditingChange])

  if (isCreating || editingAgenda) {
    return (
      <AgendaCreationForm
        existingAgenda={editingAgenda || undefined}
        onCancel={() => {
          setIsCreating(false)
          setEditingAgenda(null)
        }}
      />
    )
  }

  return (
    <div className="p-4 h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Agendas</h1>
        <div className="flex gap-2">
          <button
            onClick={handleAutoGenerate}
            className="bg-blue-600 text-white rounded-full p-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform"
            aria-label="Generar agenda automáticamente"
            title="Generar agenda automáticamente"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          <button
            onClick={() => setIsCreating(true)}
            className="bg-blue-600 text-white rounded-full p-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform"
            aria-label="Crear nueva agenda"
          >
            <PlusIcon className="w-6 h-6" />
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-gray-500 dark:text-gray-400 mt-8">Cargando agendas...</p>
      ) : agendas.length > 0 ? (
        <div className={`flex-grow overflow-y-auto pb-20 ${getFontSizeClass()}`}>
          {agendas.map((agenda) => (
            <AgendaListItem
              key={agenda.id}
              agenda={agenda}
              onClick={() => setEditingAgenda(agenda)}
              onDelete={async () => {
                try {
                  await apiService.agenda.deleteAgenda(agenda.id)
                  setAgendas((prev) => prev.filter((a) => a.id !== agenda.id))
                } catch (error) {
                  console.error("Failed to delete agenda", error)
                  alert("Error al eliminar la agenda")
                }
              }}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center flex-grow text-center">
          <CalendarIcon className="w-24 h-24 text-gray-300 dark:text-gray-600 mb-4" />
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">No hay agendas</h2>
          <p className="text-gray-500 dark:text-gray-400 text-center mt-2">Crea tu primera agenda</p>
        </div>
      )}
    </div>
  )
}
