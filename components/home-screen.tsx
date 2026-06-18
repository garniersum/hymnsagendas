"use client"

import type React from "react"
import type { Page } from "../types"
import { MusicNoteIcon, UserGroupIcon, CalendarIcon } from "./icons"

interface HomeScreenProps {
  setPage: (page: Page) => void
}

const HomeMenuButton: React.FC<{
  title: string
  icon: React.ReactNode
  onClick: () => void
  animationDelay: string
}> = ({ title, icon, onClick, animationDelay }) => {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center space-y-3 p-4 rounded-lg group active:scale-95 transition-transform animate-fade-in-up"
      style={{ animationDelay, opacity: 1 }}
      aria-label={`Ir a ${title}`}
    >
      <div className="bg-white shadow-md rounded-full p-6 text-gray-600 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
        {icon}
      </div>
      <span className="text-lg font-medium text-gray-700">{title}</span>
    </button>
  )
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ setPage }) => (
  <div className="flex flex-col justify-center items-center h-full p-4">
    <div className="space-y-10">
      <HomeMenuButton
        title="Himnos"
        icon={<MusicNoteIcon className="w-10 h-10" />}
        onClick={() => setPage("himnos")}
        animationDelay="0.1s"
      />
      <HomeMenuButton
        title="Discursantes"
        icon={<UserGroupIcon className="w-10 h-10" />}
        onClick={() => setPage("discursantes")}
        animationDelay="0.2s"
      />
      <HomeMenuButton
        title="Agenda"
        icon={<CalendarIcon className="w-10 h-10" />}
        onClick={() => setPage("agenda")}
        animationDelay="0.3s"
      />
    </div>
  </div>
)
