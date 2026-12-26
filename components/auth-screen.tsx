"use client"

import type React from "react"
import { useState } from "react"
import { supabase } from "../lib/supabase"

export const AuthScreen: React.FC<{ sessionError?: string | null }> = ({ sessionError }) => {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState<"email" | "google" | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleMagicLink = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) {
      setErrorMessage("Configura la conexión local de Supabase antes de iniciar sesión.")
      return
    }

    setLoading("email")
    setMessage(null)
    setErrorMessage(null)
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) throw error
      setMessage("Te enviamos un enlace para iniciar sesión. Revisa tu correo.")
    } catch (error) {
      console.error("Failed to send sign-in link:", error)
      setErrorMessage(error instanceof Error ? error.message : "No se pudo enviar el enlace.")
    } finally {
      setLoading(null)
    }
  }

  const handleGoogleSignIn = async () => {
    if (!supabase) {
      setErrorMessage("Configura la conexión local de Supabase antes de iniciar sesión.")
      return
    }

    setLoading("google")
    setMessage(null)
    setErrorMessage(null)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      })
      if (error) throw error
    } catch (error) {
      console.error("Failed to start Google sign-in:", error)
      setErrorMessage(error instanceof Error ? error.message : "No se pudo iniciar sesión con Google.")
      setLoading(null)
    }
  }

  return (
    <main className="flex min-h-full items-center justify-center bg-gray-50 px-5 py-10 dark:bg-gray-900">
      <section className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-xl dark:bg-gray-800">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-3xl text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" aria-hidden="true">
            ♫
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Himnos y agendas</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Inicia sesión para abrir tu unidad y tus agendas.</p>
        </div>

        <form onSubmit={handleMagicLink} className="space-y-3">
          <label htmlFor="sign-in-email" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Correo electrónico
          </label>
          <input
            id="sign-in-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading !== null}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading === "email" ? "Enviando enlace..." : "Enviar enlace mágico"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-gray-400">
          <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
          o
          <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
        </div>

        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={loading !== null}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-800 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
        >
          <span aria-hidden="true" className="text-lg font-bold text-blue-600">G</span>
          {loading === "google" ? "Conectando con Google..." : "Continuar con Google"}
        </button>

        <div aria-live="polite" className="mt-4 min-h-5 text-sm">
          {sessionError && <p role="alert" className="mb-2 text-red-600 dark:text-red-400">{sessionError}</p>}
          {message && <p className="text-green-700 dark:text-green-400">{message}</p>}
          {errorMessage && <p role="alert" className="text-red-600 dark:text-red-400">{errorMessage}</p>}
        </div>
      </section>
    </main>
  )
}
