"use client"

import type React from "react"
import { useState } from "react"
import type { Page } from "../types"
import { AuthScreen } from "../components/auth-screen"
import { ProfileSettings } from "../components/profile-settings"
import { HymnsScreen } from "../components/hymns-screen"
import { SpeakersScreen } from "../components/speakers-screen"
import { AgendaScreen } from "../components/agenda-screen"
import { BottomNav } from "../components/bottom-nav"
import { useAuth } from "../lib/auth-context"

const AuthenticatedApp: React.FC = () => {
  const [page, setPage] = useState<Page>("agenda")
  const [isEditingAgenda, setIsEditingAgenda] = useState(false)
  const [isAddingHymn, setIsAddingHymn] = useState(false)

  const renderPage = () => {
    switch (page) {
      case "settings":
        return <ProfileSettings setPage={setPage} />
      case "himnos":
        return <HymnsScreen onAddPanelChange={setIsAddingHymn} />
      case "discursantes":
        return <SpeakersScreen />
      case "agenda":
        return <AgendaScreen onEditingChange={setIsEditingAgenda} />
      default:
        return <ProfileSettings setPage={setPage} />
    }
  }

  return (
    <div className="md:flex md:justify-center md:items-center md:min-h-screen md:bg-gray-200 bg-gray-50 h-[100dvh] w-full">
      <div className="w-full h-full md:max-w-sm md:h-[800px] md:max-h-[90vh] bg-gray-50 md:rounded-3xl md:shadow-2xl overflow-hidden relative flex flex-col">
        <main className={`flex-grow overflow-hidden ${page !== "settings" && !isAddingHymn && !isEditingAgenda ? "pb-16" : ""}`}>{renderPage()}</main>
        {page !== "settings" && !isEditingAgenda && !isAddingHymn && <BottomNav activePage={page} setPage={setPage} />}
      </div>
    </div>
  )
}

const App: React.FC = () => {
  const { user, loading, sessionError } = useAuth()

  if (loading) {
    return (
      <main className="flex h-[100dvh] items-center justify-center bg-gray-50 text-gray-600 dark:bg-gray-900 dark:text-gray-300">
        Cargando sesión...
      </main>
    )
  }

  return user ? <AuthenticatedApp /> : <AuthScreen sessionError={sessionError} />
}

export default App