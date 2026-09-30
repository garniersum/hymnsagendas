import { supabase } from '../lib/supabase'
import { agendaService } from './agendaService'
import { hymnService } from './hymnService'
import { speakerService } from './speakerService'
import { HymnOrder, SpeakerOrder } from '../types'

const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
  }
}

// Obtener el próximo domingo
const getNextSunday = (): string => {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const daysUntilSunday = (7 - dayOfWeek) % 7 || 7
  const nextSunday = new Date(today)
  nextSunday.setDate(today.getDate() + daysUntilSunday)
  return nextSunday.toISOString().split('T')[0]
}

// Seleccionar himno aleatorio de una lista
const selectRandomHymn = (hymns: any[]) => {
  if (hymns.length === 0) return null
  const randomIndex = Math.floor(Math.random() * hymns.length)
  return hymns[randomIndex]
}

// Seleccionar discursantes aleatorios
const selectRandomSpeakers = (speakers: any[], count: number) => {
  const shuffled = [...speakers].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

export const autoAgendaService = {
  generateWeeklyAgenda: async (): Promise<{ success: boolean; message: string; agendaDate?: string }> => {
    try {
      checkSupabaseConfig()
      
      const nextSunday = getNextSunday()
      
      // Verificar si ya existe agenda para ese domingo
      const existingAgenda = await agendaService.getAgendaByDate(nextSunday)
      if (existingAgenda) {
        return { success: false, message: `Ya existe una agenda para el ${nextSunday}` }
      }
      
      // Obtener himnos disponibles
      const availableHymns = await hymnService.getAvailableHymns()
      
      // Obtener discursantes disponibles
      const availableSpeakers = await speakerService.getAvailableSpeakers()
      
      // Filtrar himnos por criterios
      const sacramentalHymns = availableHymns.filter(h => 
        h.topic?.toLowerCase() === 'santa cena'
      )
      
      const hogarHymns = availableHymns.filter(h => 
        h.collection?.toLowerCase().includes('hogar')
      )
      
      const otherHymns = availableHymns.filter(h => 
        !h.topic?.toLowerCase().includes('santa cena') && 
        !h.collection?.toLowerCase().includes('hogar')
      )
      
      // Seleccionar himnos
      const firstHymn = selectRandomHymn(otherHymns)
      const sacramentalHymn = selectRandomHymn(sacramentalHymns)
      const hogarHymn = selectRandomHymn(hogarHymns)
      const lastHymn = selectRandomHymn(otherHymns.filter(h => h.id !== firstHymn?.id))
      
      // Seleccionar 3 discursantes aleatorios
      const selectedSpeakers = selectRandomSpeakers(availableSpeakers, 3)
      
      // Crear la agenda
      const agenda = await agendaService.createAgenda({
        date: nextSunday,
        conducting_id: null,
        presiding_id: null,
        meeting_type: null,
        is_barrio: false,
        is_rama: false,
        is_estaca: false,
        is_distrito: false,
        asuntos_barrio: false,
        asuntos_estaca: false,
        domingo_testimonios: false
      })
      
      // Asignar himnos a la agenda
      const hymnAssignments = [
        { hymn: firstHymn, order: 'Primer himno' as HymnOrder },
        { hymn: sacramentalHymn, order: 'Sacramental' as HymnOrder },
        { hymn: hogarHymn, order: 'Intermedio o número especial' as HymnOrder },
        { hymn: lastHymn, order: 'Himno final' as HymnOrder }
      ]
      
      for (const assignment of hymnAssignments) {
        if (assignment.hymn) {
          await agendaService.addHymnToAgenda(agenda.id, assignment.hymn.id, assignment.order)
        }
      }
      
      // Asignar discursantes a la agenda
      for (let i = 0; i < selectedSpeakers.length; i++) {
        await agendaService.addSpeakerToAgenda(agenda.id, selectedSpeakers[i].id, (i + 1) as SpeakerOrder)
      }
      
      return { 
        success: true, 
        message: `Agenda generada exitosamente para el ${nextSunday}`,
        agendaDate: nextSunday
      }
      
    } catch (error) {
      console.error('Error generating weekly agenda:', error)
      return { 
        success: false, 
        message: `Error al generar agenda: ${error instanceof Error ? error.message : 'Unknown error'}` 
      }
    }
  }
}