"use client"

import type React from "react"
import type { Page } from "../types"
import { UserGroupIcon } from "./icons"
import { DisplayOptions } from "./display-options"

interface ProfileSettingsProps {
  setPage: (page: Page) => void
}

export const ProfileSettings: React.FC<ProfileSettingsProps> = ({ setPage }) => (
  <div className="flex flex-col h-full overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900">
    <div className="flex flex-col items-center space-y-6 mb-8">
      <div className="bg-gray-200 dark:bg-gray-700 rounded-full w-24 h-24 flex items-center justify-center">
        <UserGroupIcon className="w-12 h-12 text-gray-600 dark:text-gray-300" />
      </div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Settings</h1>
    </div>
    
    <div className="space-y-6 pb-8">
      <DisplayOptions />
      
      <div className="w-full pt-4">
        <button
          onClick={() => setPage("agenda")}
          className="w-full bg-blue-600 text-white rounded-full px-6 py-3 shadow-lg hover:bg-blue-700 active:scale-95 transition-transform text-lg font-medium"
        >
          Ir a Agenda
        </button>
      </div>
    </div>
  </div>
)
