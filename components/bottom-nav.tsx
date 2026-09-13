"use client"

import type React from "react"
import type { Page } from "../types"
import { HomeIcon, MusicNoteIcon, UserGroupIcon, CalendarIcon } from "./icons"

interface BottomNavProps {
  activePage: Page
  setPage: (page: Page) => void
}

export const BottomNav: React.FC<BottomNavProps> = ({ activePage, setPage }) => {
  const navItems: { page: Page; label: string; icon: React.ReactNode }[] = [
    { page: "agenda", label: "Home", icon: <CalendarIcon className="w-6 h-6" /> },
    { page: "himnos", label: "Himnos", icon: <MusicNoteIcon className="w-6 h-6" /> },
    { page: "discursantes", label: "Discursantes", icon: <UserGroupIcon className="w-6 h-6" /> },
    { page: "perfil", label: "Perfil", icon: <UserGroupIcon className="w-6 h-6" /> },
    //{ page: "agenda", label: "Agenda", icon: <CalendarIcon className="w-6 h-6" /> },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 h-16 bg-white shadow-[0_-2px_5px_rgba(0,0,0,0.1)] flex justify-around items-center md:absolute">
      {navItems.map((item) => (
        <button
          key={item.page}
          onClick={() => setPage(item.page)}
          className={`flex flex-col items-center justify-center w-full h-full transition-colors ${
            activePage === item.page ? "text-blue-600" : "text-gray-500 hover:text-blue-500"
          }`}
        >
          {item.icon}
          <span className="text-xs font-medium">{item.label}</span>
        </button>
      ))}
    </div>
  )
}
