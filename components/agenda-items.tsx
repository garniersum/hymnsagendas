"use client"

import type React from "react"
import { useRef } from "react"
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
import { MusicNoteIcon, ChevronDownIcon } from "./icons"
import { usePreferences } from "../lib/preferences-context"

interface AgendaSpeakerItemProps {
  speaker: AssignedSpeaker
  draggable?: boolean
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  onUpdate: (id: number, updates: Partial<AssignedSpeaker>) => void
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
  isExpanded,
  onToggleExpand,
}) => {
  const { fontSize } = usePreferences()
  const cardRef = useRef<HTMLDivElement>(null)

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
    if (cardRef.current) {
      e.dataTransfer.setDragImage(cardRef.current, 0, 0)
    }
    onDragStart?.(e)
  }

  return (
    <div
      ref={cardRef}
      className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-3 transition-all ${isDragging ? "opacity-50" : ""}`}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-center space-x-3 cursor-pointer" onClick={onToggleExpand}>
        <div
          className="cursor-grab active:cursor-grabbing"
          draggable={draggable}
          onDragStart={handleDragStartLocal}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold flex-shrink-0">
            {speaker.order}º
          </div>
        </div>
        <div className="flex-grow">
          <p className="font-bold text-gray-800 dark:text-gray-300">{speaker.name}</p>
          {speaker.topic && <p className={`text-sm text-gray-500 dark:text-gray-400 ${getFontSizeClass()}`}>{speaker.topic}</p>}
        </div>
        <button className="text-gray-400 p-1 rounded-full hover:bg-gray-100">
          <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
        </button>
      </div>
      {isExpanded && (
        <div
          className="mt-3 pt-3 border-t border-gray-100 grid gap-3 animate-fade-in-up"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="text"
            placeholder="Tema"
            className={`w-full px-3 py-2 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
            value={speaker.topic || ""}
            onChange={(e) => onUpdate(speaker.id, { topic: e.target.value || null })}
          />
          <input
            type="text"
            placeholder="Link"
            className={`w-full px-3 py-2 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
            value={speaker.link || ""}
            onChange={(e) => onUpdate(speaker.id, { link: e.target.value || null })}
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              className={`w-full px-3 py-2 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
              value={speaker.sexo}
              onChange={(e) => onUpdate(speaker.id, { sexo: e.target.value as Sexo })}
            >
              <option value="Hombre">Hombre</option>
              <option value="Mujer">Mujer</option>
            </select>
            <select
              className={`w-full px-3 py-2 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
              value={speaker.order || ""}
              onChange={(e) =>
                onUpdate(speaker.id, {
                  order: e.target.value ? (Number.parseInt(e.target.value) as SpeakerOrder) : null,
                })
              }
            >
              <option value="">Orden</option>
              {SPEAKER_ORDERS.map((o) => (
                <option key={o} value={o}>
                  {o}º
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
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
  isExpanded,
  onToggleExpand,
}) => {
  const { fontSize } = usePreferences()
  const cardRef = useRef<HTMLDivElement>(null)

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
    if (cardRef.current) {
      e.dataTransfer.setDragImage(cardRef.current, 0, 0)
    }
    onDragStart?.(e)
  }

  return (
    <div
      ref={cardRef}
      className={`bg-white dark:bg-gray-800 dark:border-gray-600 rounded-lg shadow-sm border border-gray-200 p-3 transition-all ${isDragging ? "opacity-50" : ""}`}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-center space-x-3 cursor-pointer" onClick={onToggleExpand}>
        <div
          className="cursor-grab active:cursor-grabbing"
          draggable={draggable}
          onDragStart={handleDragStartLocal}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-gray-200 rounded-md w-10 h-10 flex items-center justify-center flex-shrink-0">
            <MusicNoteIcon className="w-6 h-6 text-gray-600" />
          </div>
        </div>
        <div className="flex-grow">
          <p className="font-bold text-gray-800 dark:text-gray-300">
            {hymn.number} - {hymn.title}
          </p>
          {hymn.order && <p className={`text-sm text-gray-500 dark:text-gray-400 ${getFontSizeClass()}`}>{hymn.order}</p>}
        </div>
        <button className="text-gray-400 p-1 rounded-full hover:bg-gray-100">
          <ChevronDownIcon className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
        </button>
      </div>
      {isExpanded && (
        <div
          className="mt-3 pt-3 border-t border-gray-100 grid gap-3 animate-fade-in-up"
          onClick={(e) => e.stopPropagation()}
        >
          <select
            className={`w-full px-3 py-2 text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${getFontSizeClass()}`}
            value={hymn.order || ""}
            onChange={(e) => onUpdate(hymn.id, { order: e.target.value as HymnOrder })}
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
