"use client"

import type React from "react"
import { useRef, useState, useCallback, useEffect } from "react"
import {
  type Hymn,
  type Speaker,
  type Sexo,
  type SpeakerOrder,
  type HymnOrder,
  type AssignedSpeaker,
  type AssignedHymn,
  HYMN_ORDERS,
  SPEAKER_ORDERS,
} from "../types"
import { MusicNoteIcon, ChevronDownIcon, TrashIcon } from "./icons"
import { usePreferences } from "../lib/preferences-context"
import { useDebounce } from "../lib/utils"
import { ConfirmModal } from "./confirm-modal"
import { Printer } from "lucide-react"

type TextFieldSaveStatus = "idle" | "saving"

interface AgendaSpeakerItemProps {
  speaker: AssignedSpeaker
  draggable?: boolean
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  onUpdate: (id: number, updates: Partial<AssignedSpeaker>) => void
  onSaveTextField?: (id: number, field: "topic" | "link", value: string | null) => Promise<void>
  onSaveTopicOnBlur?: (id: number, topic: string | null) => Promise<void>
  readOnly?: boolean
  onDelete?: (id: number) => void
  onPrintInvitation?: (speaker: AssignedSpeaker) => void
  isExpanded: boolean
  onToggleExpand: () => void
}

export const AgendaSpeakerItem: React.FC<AgendaSpeakerItemProps> = ({
  speaker,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  onUpdate,
  onSaveTextField,
  onSaveTopicOnBlur,
  readOnly = false,
  onDelete,
  onPrintInvitation,
  isExpanded,
  onToggleExpand,
}) => {
  const { fontSize } = usePreferences()
  const cardRef = useRef<HTMLDivElement>(null)
  
  // Local state for form fields
  const [localTopic, setLocalTopic] = useState(speaker.topic || "")
  const [localLink, setLocalLink] = useState(speaker.link || "")
  const [localSexo, setLocalSexo] = useState(speaker.sexo)
  const [localOrder, setLocalOrder] = useState(speaker.order || "")
  const [textSaveStatus, setTextSaveStatus] = useState<Record<"topic" | "link", TextFieldSaveStatus>>({
    topic: "idle",
    link: "idle",
  })
  
  // State for delete functionality
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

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

  const handleDragStartLocal = (e: React.DragEvent) => {
    if (readOnly) return
    if (cardRef.current) {
      e.dataTransfer.setDragImage(cardRef.current, 0, 0)
    }
    onDragStart?.(e)
  }

  const handleTopicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (readOnly) return
    const value = e.target.value
    setLocalTopic(value)
    setTextSaveStatus((current) => ({ ...current, topic: "idle" }))
    if (!onSaveTextField && !onSaveTopicOnBlur) debouncedUpdate(speaker.id, { topic: value || null })
  }

  const handleLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (readOnly) return
    const value = e.target.value
    setLocalLink(value)
    setTextSaveStatus((current) => ({ ...current, link: "idle" }))
    if (!onSaveTextField) debouncedUpdate(speaker.id, { link: value || null })
  }

  const handleTextFieldBlur = async (field: "topic" | "link", value: string) => {
    if (readOnly) return
    const saveField = field === "topic" && onSaveTopicOnBlur
      ? () => onSaveTopicOnBlur(speaker.id, value || null)
      : onSaveTextField
        ? () => onSaveTextField(speaker.id, field, value || null)
        : null
    if (!saveField || (speaker[field] ?? "") === value) return

    setTextSaveStatus((current) => ({ ...current, [field]: "saving" }))
    try {
      await saveField()
    } catch (error) {
      console.error(`Failed to save speaker ${field}:`, error)
    } finally {
      setTextSaveStatus((current) => ({ ...current, [field]: "idle" }))
    }
  }

  const handleSexoChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (readOnly) return
    const value = e.target.value as Sexo
    setLocalSexo(value)
    debouncedUpdate(speaker.id, { sexo: value })
  }

  const handleOrderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (readOnly) return
    const value = e.target.value
    setLocalOrder(value)
    debouncedUpdate(speaker.id, {
      order: value ? (Number.parseInt(value) as SpeakerOrder) : null,
    })
  }

  const handleDeleteClick = () => {
    if (readOnly) return
    setShowDeleteModal(true)
  }

  const handleDeleteConfirm = () => {
    setShowDeleteModal(false)
    setIsDeleting(true)
    setTimeout(() => {
      onDelete?.(speaker.id)
    }, 300) // Wait for fade out animation
  }

  const handleDeleteCancel = () => {
    setShowDeleteModal(false)
  }

  return (
    <>
      <div
        ref={cardRef}
        className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-3 transition-all ${isDragging ? "opacity-50" : ""} ${isDeleting ? "opacity-0 transition-opacity duration-300" : ""}`}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <div className="flex items-center space-x-3 cursor-pointer" onClick={onToggleExpand}>
          <div
            className={readOnly ? "cursor-default" : "cursor-grab active:cursor-grabbing"}
            draggable={!readOnly && draggable}
            onDragStart={handleDragStartLocal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 font-bold flex-shrink-0">
              {speaker.order}º
            </div>
          </div>
          <div className="flex-grow">
            <p className="font-bold text-gray-800 dark:text-white">{speaker.name}</p>
            {speaker.topic && <p className={`text-sm text-gray-500 dark:text-gray-400 ${getFontSizeClass()}`}>{speaker.topic}</p>}
          </div>
          <button className="text-gray-400 dark:text-gray-500 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
            <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
          </button>
        </div>
        {isExpanded && (
          <div
            className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 grid gap-3 animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              placeholder="Tema"
              className={`w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
              value={localTopic}
              onChange={handleTopicChange}
              onBlur={(e) => void handleTextFieldBlur("topic", e.currentTarget.value)}
              disabled={readOnly || textSaveStatus.topic === "saving"}
            />
            <input
              type="text"
              placeholder="Link"
              className={`w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
              value={localLink}
              onChange={handleLinkChange}
              onBlur={(e) => void handleTextFieldBlur("link", e.currentTarget.value)}
              disabled={readOnly || textSaveStatus.link === "saving"}
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                className={`w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
                value={localSexo}
                onChange={handleSexoChange}
                disabled={readOnly}
              >
                <option value="Hombre">Hombre</option>
                <option value="Mujer">Mujer</option>
              </select>
              <select
                className={`w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
                value={localOrder}
                onChange={handleOrderChange}
                disabled={readOnly}
              >
                <option value="">Orden</option>
                {SPEAKER_ORDERS.map((o) => (
                  <option key={o} value={o}>
                    {o}º
                  </option>
                ))}
              </select>
            </div>
            {((onDelete && !readOnly) || onPrintInvitation) && (
              <div className={`mt-2 grid gap-2 ${onDelete && !readOnly && onPrintInvitation ? "grid-cols-2" : "grid-cols-1"}`}>
                {onPrintInvitation && (
                  <button
                    onClick={() => onPrintInvitation({ ...speaker, topic: localTopic.trim() || null, sexo: localSexo })}
                    className="px-3 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors flex items-center justify-center gap-2"
                    aria-label={`Imprimir carta de invitación para ${speaker.name}`}
                    title="Imprimir carta de invitación"
                  >
                    <Printer className="w-4 h-4" />
                    <span className="text-sm font-medium">Imprimir carta</span>
                  </button>
                )}
                {onDelete && !readOnly && (
                  <button
                    onClick={handleDeleteClick}
                    className="px-3 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors flex items-center justify-center gap-2"
                  >
                    <TrashIcon className="w-4 h-4" />
                    <span className="text-sm font-medium">Eliminar asignación</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Eliminar asignación"
        message={`¿Estás seguro de que quieres eliminar la asignación de ${speaker.name}?`}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
        confirmText="Eliminar"
        cancelText="Cancelar"
      />
    </>
  )
}

interface AgendaHymnItemProps {
  hymn: AssignedHymn
  draggable?: boolean
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  onUpdate: (id: number, updates: Partial<AssignedHymn>) => void
  onSaveOrderOnBlur?: (id: number, order: HymnOrder | null) => Promise<void>
  readOnly?: boolean
  onDelete?: (id: number) => void
  isExpanded: boolean
  onToggleExpand: () => void
}

export const AgendaHymnItem: React.FC<AgendaHymnItemProps> = ({
  hymn,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  onUpdate,
  onSaveOrderOnBlur,
  readOnly = false,
  onDelete,
  isExpanded,
  onToggleExpand,
}) => {
  const { fontSize } = usePreferences()
  const cardRef = useRef<HTMLDivElement>(null)
  
  // Local state for form fields
  const [localOrder, setLocalOrder] = useState(hymn.order || "")
  
  // State for delete functionality
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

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

  const handleDragStartLocal = (e: React.DragEvent) => {
    if (readOnly) return
    if (cardRef.current) {
      e.dataTransfer.setDragImage(cardRef.current, 0, 0)
    }
    onDragStart?.(e)
  }

  const handleOrderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (readOnly) return
    const value = e.target.value
    setLocalOrder(value)
    if (!onSaveOrderOnBlur) debouncedUpdate(hymn.id, { order: value as HymnOrder })
  }

  const handleOrderBlur = async (value: string) => {
    if (readOnly) return
    if (!onSaveOrderOnBlur || (hymn.order || "") === value) return

    try {
      await onSaveOrderOnBlur(hymn.id, value ? value as HymnOrder : null)
    } catch (error) {
      console.error("Failed to save hymn order:", error)
    }
  }

  const handleDeleteClick = () => {
    if (readOnly) return
    setShowDeleteModal(true)
  }

  const handleDeleteConfirm = () => {
    setShowDeleteModal(false)
    setIsDeleting(true)
    setTimeout(() => {
      onDelete?.(hymn.id)
    }, 300) // Wait for fade out animation
  }

  const handleDeleteCancel = () => {
    setShowDeleteModal(false)
  }

  return (
    <>
      <div
        ref={cardRef}
        className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-3 transition-all ${isDragging ? "opacity-50" : ""} ${isDeleting ? "opacity-0 transition-opacity duration-300" : ""}`}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <div className="flex items-center space-x-3 cursor-pointer" onClick={onToggleExpand}>
          <div
            className={readOnly ? "cursor-default" : "cursor-grab active:cursor-grabbing"}
            draggable={!readOnly && draggable}
            onDragStart={handleDragStartLocal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gray-200 rounded-md w-10 h-10 flex items-center justify-center flex-shrink-0">
              <MusicNoteIcon className="w-6 h-6 text-gray-600" />
            </div>
          </div>
          <div className="flex-grow">
            <p className="font-bold text-gray-800 dark:text-white">
              {hymn.number} - {hymn.title}
            </p>
            {hymn.order && <p className={`text-sm text-gray-500 dark:text-gray-400 ${getFontSizeClass()}`}>{hymn.order}</p>}
          </div>
          <button className="text-gray-400 dark:text-gray-500 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
            <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
          </button>
        </div>
        {isExpanded && (
          <div
            className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 grid gap-3 animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <select
              className={`w-full px-3 py-2 text-sm text-gray-700 dark:text-gray-200 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
              value={localOrder}
              onChange={handleOrderChange}
              onBlur={(e) => void handleOrderBlur(e.currentTarget.value)}
              disabled={readOnly}
            >
              <option value="">Seleccionar orden</option>
              {HYMN_ORDERS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            {onDelete && !readOnly && (
              <button
                onClick={handleDeleteClick}
                className="w-full mt-2 px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors flex items-center justify-center gap-2"
              >
                <TrashIcon className="w-4 h-4" />
                <span className="text-sm font-medium">Eliminar asignación</span>
              </button>
            )}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={showDeleteModal}
        title="Eliminar asignación"
        message={`¿Estás seguro de que quieres eliminar la asignación del himno ${hymn.number} - ${hymn.title}?`}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
        confirmText="Eliminar"
        cancelText="Cancelar"
      />
    </>
  )
}
