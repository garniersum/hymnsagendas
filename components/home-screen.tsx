"use client"

import type React from "react"
import type { Page } from "../types"
import { UserGroupIcon } from "./icons"

interface HomeScreenProps {
  setPage: (page: Page) => void
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ setPage }) => (
  <div className="flex flex-col justify-center items-center h-full p-4">
    <div className="flex flex-col items-center space-y-6">
      <div className="bg-gray-200 rounded-full w-24 h-24 flex items-center justify-center">
        <UserGroupIcon className="w-12 h-12 text-gray-600" />
      </div>
      <h1 className="text-2xl font-bold text-gray-800">Perfil</h1>
      <p className="text-gray-500 text-center">Sección de perfil en desarrollo</p>
      <div className="w-full pt-8">
        <button
          onClick={() => setPage("agenda")}
          className="w-full bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform text-sm font-medium"
        >
          Ir a Agenda
        </button>
      </div>
    </div>
  </div>
)
