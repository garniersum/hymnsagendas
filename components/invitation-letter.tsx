"use client"

import type React from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import type { AssignedSpeaker } from "../types"
import { appSettingsService } from "../services/appSettingsService"

interface InvitationPrintData {
  speaker: AssignedSpeaker
  barrioName: string
  stakeName: string
}

export const useInvitationPrint = () => {
  const [invitation, setInvitation] = useState<InvitationPrintData | null>(null)

  const printInvitation = useCallback(async (speaker: AssignedSpeaker) => {
    try {
      const settings = await appSettingsService.getSettings()
      const barrioName = settings?.barrio_name?.trim()
      const stakeName = settings?.stake_name?.trim()

      if (!barrioName || !stakeName) {
        alert("Completa el nombre del barrio y de la estaca en Ajustes antes de imprimir la carta.")
        return
      }

      setInvitation({ speaker, barrioName, stakeName })
    } catch (error) {
      console.error("Failed to load unit settings for invitation letter:", error)
      alert("No se pudo cargar la información de la unidad para imprimir la carta.")
    }
  }, [])

  const clearInvitation = useCallback(() => setInvitation(null), [])

  return { invitation, printInvitation, clearInvitation }
}

export const InvitationLetterPrint: React.FC<{
  invitation: InvitationPrintData | null
  onPrintComplete: () => void
}> = ({ invitation, onPrintComplete }) => {
  const articleRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!invitation) return

    let cancelled = false
    const handleAfterPrint = () => onPrintComplete()
    window.addEventListener("afterprint", handleAfterPrint)

    const printAfterFontsLoad = async () => {
      try {
        const fontSpecs = [
          { selector: ".invitation-print-unit", size: "24pt" },
          { selector: ".invitation-print-location", size: "18pt" },
          { selector: ".invitation-print-greeting", size: "19pt" },
          { selector: ".invitation-print-name", size: "20pt" },
          { selector: ".invitation-print-comfortaa", size: "15pt" },
        ]
        if ("fonts" in document) {
          const fontLoadResults = await Promise.allSettled(
            fontSpecs.map(({ selector, size }) =>
              Promise.resolve().then(() => {
                const element = articleRef.current?.querySelector<HTMLElement>(selector)
                if (!element) throw new Error(`Invitation font element not found: ${selector}`)
                const { fontFamily } = window.getComputedStyle(element)
                return document.fonts.load(`${size} ${fontFamily}`, element.textContent ?? "")
              }),
            ),
          )
          const failedLoads = fontLoadResults.filter((result) => result.status === "rejected")
          if (failedLoads.length > 0) {
            console.warn("Some invitation fonts could not be loaded; printing with browser fallbacks.")
          }
          await document.fonts.ready
        }
      } catch (error) {
        console.warn("Could not verify invitation fonts; continuing with browser fallbacks.", error)
      }

      if (!cancelled) {
        window.print()
      }
    }

    void printAfterFontsLoad()

    return () => {
      cancelled = true
      window.removeEventListener("afterprint", handleAfterPrint)
    }
  }, [invitation, onPrintComplete])

  if (!invitation) return null

  return createPortal(
    <article ref={articleRef} className="invitation-print-root" aria-label="Carta de invitación">
      <header className="invitation-print-header">
        <div className="invitation-print-unit">
          <p>Barrio {invitation.barrioName}</p>
          <p>Estaca {invitation.stakeName}</p>
        </div>
        <p className="invitation-print-location">
          Guatemala, {new Date().toLocaleDateString("es-GT")}
        </p>
      </header>
      <div className="invitation-print-rule" />
      <main className="invitation-print-body">
        <p className="invitation-print-greeting invitation-print-comfortaa">
          Estimad{invitation.speaker.sexo === "Mujer" ? "a hermana" : "o hermano"}:
        </p>
        <p className="invitation-print-name">{invitation.speaker.name}</p>
        <p className="invitation-print-comfortaa">
          Es un placer para nosotros saludarle y extenderle una cordial invitación para que comparta un discurso con los demás santos el próximo:
        </p>
        <p className="invitation-print-assigned-date invitation-print-comfortaa">
          {invitation.speaker.assignedDate
            ? new Date(`${invitation.speaker.assignedDate}T00:00:00`).toLocaleDateString("es-GT", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : ""}
        </p>
        <p className="invitation-print-comfortaa">
          Le sugerimos que pida la guía e inspiración del Espíritu Santo para preparar esta importante asignación. Recomendamos que utilice principalmente las sagradas escrituras y las palabras de los profetas y apóstoles de estos últimos días.
        </p>
        <p className="invitation-print-topic-label invitation-print-comfortaa">El tema de su discurso es:</p>
        <p className="invitation-print-topic invitation-print-comfortaa">
          {invitation.speaker.topic || "Tema por definir"}
        </p>
        <p className="invitation-print-comfortaa">
          El tiempo asignado para su discurso es de 10 a 12 minutos. Agradeceríamos mucho su participación y que se presente con 15 minutos de anticipación a la reunión. Rogamos que el Padre Celestial le ayude a declarar Sus palabras ese día.
        </p>
        <p className="invitation-print-closing invitation-print-comfortaa">
          Atentamente,
          <br />
          <span className="invitation-print-bishopric">El Obispado</span>
        </p>
      </main>
    </article>,
    document.body,
  )
}
