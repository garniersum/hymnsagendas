// Servicio API combinado para mantener compatibilidad con componentes existentes
// Este servicio actúa como un wrapper alrededor de los servicios de Supabase

import { hymnService } from './hymnService'
import { speakerService } from './speakerService'
import { agendaService } from './agendaService'
import { leaderService } from './leaderService'
import { Hymn, Speaker, HymnOrder, SpeakerOrder } from '../types'
import { supabase } from '../lib/supabase'

// Interface compatible con mockData para himnos
export interface HymnWithAssignment extends Hymn {
  assignedDate: string | null
  order: HymnOrder | null
}

// Interface compatible con mockData para discursantes
export interface SpeakerWithAssignment extends Speaker {
  assignedDate: string | null
  order: SpeakerOrder | null
  topic: string | null
  link: string | null
}

// Check if Supabase is configured
const isSupabaseConfigured = () => {
  return supabase !== null
}

export const apiService = {
  // HimnService wrapper para compatibilidad
  hymn: {
    getHymns: async (): Promise<HymnWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return hymnService.getHymnsWithAllAssignments()
    },

    getHymnsWithAssignments: async (date: string): Promise<HymnWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return hymnService.getHymnsWithAssignments(date)
    },

    getAvailableHymns: async (): Promise<HymnWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      const hymns = await hymnService.getAvailableHymns()
      return hymns.map(h => ({ ...h, assignedDate: null, order: null }))
    },

    getScheduledHymns: async (): Promise<HymnWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return hymnService.getScheduledHymns()
    },

    getUsedHymns: async (): Promise<HymnWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return hymnService.getUsedHymns()
    },

    updateHymn: async (id: number, updates: Partial<Omit<HymnWithAssignment, 'id'>>): Promise<HymnWithAssignment> => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
      }
      
      console.log('updateHymn called with:', { id, updates })
      
      // Obtener el himno actual para verificar su estado actual
      const currentHymn = await hymnService.getHymns()
      const hymn = currentHymn.find(h => h.id === id)
      if (!hymn) throw new Error('Hymn not found')
      
      // Si hay assignedDate, necesitamos manejar la asignación a agenda
      if (updates.assignedDate !== undefined) {
        let agenda = updates.assignedDate ? await agendaService.getAgendaByDate(updates.assignedDate) : null
        console.log('Agenda found:', agenda)

        // Crear agenda si no existe
        if (!agenda && updates.assignedDate) {
          console.log('Creating new agenda for date:', updates.assignedDate)
          agenda = await agendaService.createAgenda({
            date: updates.assignedDate,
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
          console.log('Agenda created:', agenda)
        }

        if (agenda) {
          if (updates.assignedDate === null) {
            // Remover de agenda
            console.log('Removing hymn from agenda')
            await hymnService.removeFromAgenda(id, agenda.id)
          } else {
            // Asignar o actualizar en agenda
            console.log('Assigning hymn to agenda:', { id, agendaId: agenda.id, order: updates.order })
            const existing = await hymnService.getHymnsWithAssignments(updates.assignedDate)
            const existingAssignment = existing.find(h => h.id === id)
            
            if (existingAssignment) {
              console.log('Updating existing hymn order')
              await hymnService.updateHymnInAgenda(id, agenda.id, updates.order || null)
            } else {
              console.log('Creating new hymn assignment')
              await hymnService.assignToAgenda(id, agenda.id, updates.order || null)
            }
          }
        }
      } else if (updates.order !== undefined && updates.assignedDate) {
        // Si solo se actualiza el orden y el himno ya tiene fecha asignada
        console.log('Updating order for existing assigned hymn:', { id, assignedDate: updates.assignedDate, order: updates.order })
        const agenda = await agendaService.getAgendaByDate(updates.assignedDate)
        if (agenda) {
          await hymnService.updateHymnInAgenda(id, agenda.id, updates.order || null)
        }
      }

      // Actualizar datos del himno si hay otros campos
      const { assignedDate, order, ...hymnUpdates } = updates
      if (Object.keys(hymnUpdates).length > 0) {
        return hymnService.updateHymn(id, hymnUpdates) as Promise<HymnWithAssignment>
      }

      // Retornar el himno actualizado con la información de asignación correcta
      const hymns = await hymnService.getHymns()
      const updatedHymn = hymns.find(h => h.id === id)
      if (!updatedHymn) throw new Error('Hymn not found')
      
      // Si hay una assignedDate, obtener el himno con su asignación
      if (updates.assignedDate) {
        const assignedHymns = await hymnService.getHymnsWithAssignments(updates.assignedDate)
        const assignedHymn = assignedHymns.find(h => h.id === id)
        if (assignedHymn) {
          return assignedHymn as HymnWithAssignment
        }
      }
      
      // Si no hay asignación o no se encontró, retornar el himno básico
      return {
        ...updatedHymn,
        assignedDate: updates.assignedDate || null,
        order: updates.order || null
      } as HymnWithAssignment
    }
  },

  // SpeakerService wrapper para compatibilidad
  speaker: {
    getSpeakers: async (): Promise<SpeakerWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return speakerService.getSpeakersWithAllAssignments()
    },

    getSpeakersWithAssignments: async (date: string): Promise<SpeakerWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return speakerService.getSpeakersWithAssignments(date)
    },

    getAvailableSpeakers: async (): Promise<SpeakerWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      const speakers = await speakerService.getAvailableSpeakers()
      return speakers.map(s => ({ ...s, assignedDate: null, order: null, topic: null, link: null }))
    },

    getScheduledSpeakers: async (): Promise<SpeakerWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return speakerService.getScheduledSpeakers()
    },

    getUsedSpeakers: async (): Promise<SpeakerWithAssignment[]> => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return speakerService.getUsedSpeakers()
    },

    updateSpeaker: async (id: number, updates: Partial<Omit<SpeakerWithAssignment, 'id'>>): Promise<SpeakerWithAssignment> => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
      }
      
      console.log('updateSpeaker called with:', { id, updates })
      
      // Obtener el discursante actual para verificar su estado actual
      const currentSpeakers = await speakerService.getSpeakers()
      const speaker = currentSpeakers.find(s => s.id === id)
      if (!speaker) throw new Error('Speaker not found')
      
      // Si hay assignedDate, necesitamos manejar la asignación a agenda
      if (updates.assignedDate !== undefined) {
        let agenda = updates.assignedDate ? await agendaService.getAgendaByDate(updates.assignedDate) : null
        console.log('Agenda found:', agenda)

        // Crear agenda si no existe
        if (!agenda && updates.assignedDate) {
          console.log('Creating new agenda for date:', updates.assignedDate)
          agenda = await agendaService.createAgenda({
            date: updates.assignedDate,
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
          console.log('Agenda created:', agenda)
        }

        if (agenda) {
          if (updates.assignedDate === null) {
            // Remover de agenda
            console.log('Removing speaker from agenda')
            await speakerService.removeFromAgenda(id, agenda.id)
          } else {
            // Asignar o actualizar en agenda
            console.log('Assigning speaker to agenda:', { id, agendaId: agenda.id, order: updates.order })
            const existing = await speakerService.getSpeakersWithAssignments(updates.assignedDate)
            const existingAssignment = existing.find(s => s.id === id)

            if (existingAssignment) {
              console.log('Updating existing speaker order')
              await speakerService.updateSpeakerOrder(id, agenda.id, updates.order || null)
            } else {
              console.log('Creating new speaker assignment')
              await speakerService.assignToAgenda(id, agenda.id, updates.order || null)
            }
          }
        }
      }

      // Actualizar datos del discursante si hay otros campos
      const { assignedDate, order, topic, link, ...speakerUpdates } = updates
      
      // Manejar topic y link si están en updates
      if (topic !== undefined || link !== undefined) {
        const agenda = updates.assignedDate ? await agendaService.getAgendaByDate(updates.assignedDate) : null
        if (agenda) {
          await speakerService.updateSpeakerInAgenda(id, agenda.id, { topic, link })
        }
      }
      
      if (Object.keys(speakerUpdates).length > 0) {
        return speakerService.updateSpeaker(id, speakerUpdates) as Promise<SpeakerWithAssignment>
      }

      // Retornar el discursante actualizado con la información de asignación correcta
      const speakers = await speakerService.getSpeakers()
      const updatedSpeaker = speakers.find(s => s.id === id)
      if (!updatedSpeaker) throw new Error('Speaker not found')
      
      // Si hay una assignedDate, obtener el discursante con su asignación
      if (updates.assignedDate) {
        const assignedSpeakers = await speakerService.getSpeakersWithAssignments(updates.assignedDate)
        const assignedSpeaker = assignedSpeakers.find(s => s.id === id)
        if (assignedSpeaker) {
          return assignedSpeaker as SpeakerWithAssignment
        }
      }
      
      // Si no hay asignación o no se encontró, retornar el discursante básico
      return {
        ...updatedSpeaker,
        assignedDate: updates.assignedDate || null,
        order: updates.order || null,
        topic: updates.topic || null,
        link: updates.link || null
      } as SpeakerWithAssignment
    }
  },

  // AgendaService wrapper
  agenda: {
    getAgendas: async () => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return agendaService.getAgendas()
    },
    getAgendaByDate: async (date: string) => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning null')
        return null
      }
      return agendaService.getAgendaByDate(date)
    },
    getAgendaWithDetails: async (date: string) => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty result')
        return { agenda: null, hymns: [], speakers: [] }
      }
      return agendaService.getAgendaWithDetails(date)
    },
    createAgenda: async (agenda: any) => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
      }
      return agendaService.createAgenda(agenda)
    },
    updateAgenda: async (id: number, updates: any) => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
      }
      return agendaService.updateAgenda(id, updates)
    },
    deleteAgenda: async (id: number) => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
      }
      return agendaService.deleteAgenda(id)
    }
  },

  // LeaderService wrapper
  leader: {
    getLeaders: async () => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return leaderService.getLeaders()
    },
    getLeaderById: async (id: number) => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning null')
        return null
      }
      return leaderService.getLeaderById(id)
    }
  }
}