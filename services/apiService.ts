// Servicio API combinado para mantener compatibilidad con componentes existentes
// Este servicio actúa como un wrapper alrededor de los servicios de Supabase

import { hymnService } from './hymnService'
import { speakerService } from './speakerService'
import { agendaService } from './agendaService'
import { leaderService } from './leaderService'
import { collectionService } from './collectionService'
import { topicService } from './topicService'
import { appSettingsService } from './appSettingsService'
import { Hymn, HymnWithRelations, Speaker, HymnOrder, SpeakerOrder, AssignedHymn } from '../types'
import { supabase } from '../lib/supabase'

// Interface compatible con mockData para himnos
export interface HymnWithAssignment extends HymnWithRelations {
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
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
      }
      
      console.log('updateHymn called with:', { id, updates })
      
      // Obtener el himno actual con todas sus asignaciones para verificar su estado actual
      const currentHymns = await hymnService.getHymnsWithAllAssignments()
      const hymn = currentHymns.find(h => h.id === id)
      if (!hymn) throw new Error('Hymn not found')
      
      // Si hay assignedDate, necesitamos manejar la asignación a agenda
      if (updates.assignedDate !== undefined) {
        if (updates.assignedDate === null) {
          // Remover de agenda - usar la fecha actual del himno
          console.log('Removing hymn from agenda')
          const currentAgenda = hymn.assignedDate ? await agendaService.getAgendaByDate(hymn.assignedDate) : null
          if (currentAgenda) {
            await hymnService.removeFromAgenda(id, currentAgenda.id)
          }
        } else {
          // Asignar o actualizar en agenda
          let agenda = await agendaService.getAgendaByDate(updates.assignedDate)
          console.log('Agenda found:', agenda)

          // Crear agenda si no existe
          if (!agenda) {
            console.log('Creating new agenda for date:', updates.assignedDate)
            const settings = await appSettingsService.getSettings()
            agenda = await agendaService.createAgenda({
              date: updates.assignedDate,
              conducting_id: null,
              presiding_id: null,
              meeting_type: null,
              unit_type: settings?.default_unit_type || 'barrio',
              asuntos_barrio: false,
              asuntos_estaca: false,
              domingo_testimonios: false
            })
            console.log('Agenda created:', agenda)
          }

          if (agenda) {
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
      }

      // Actualizar datos del himno si hay otros campos
      const { assignedDate, order, ...hymnUpdates } = updates
      
      // Manejar order si está en updates y hay assignedDate
      if (order !== undefined) {
        const dateToUse = updates.assignedDate !== undefined ? updates.assignedDate : hymn.assignedDate
        const agenda = dateToUse ? await agendaService.getAgendaByDate(dateToUse) : null
        if (agenda) {
          await hymnService.updateHymnInAgenda(id, agenda.id, order || null)
        }
      }
      
      if (Object.keys(hymnUpdates).length > 0) {
        return hymnService.updateHymn(id, hymnUpdates) as Promise<HymnWithAssignment>
      }

      // Retornar el himno actualizado con la información de asignación correcta
      const hymns = await hymnService.getHymns()
      const updatedHymn = hymns.find(h => h.id === id)
      if (!updatedHymn) throw new Error('Hymn not found')
      
      // Determinar la fecha final para buscar la asignación
      const finalDate = updates.assignedDate !== undefined ? updates.assignedDate : hymn.assignedDate
      
      // Si hay una assignedDate, obtener el himno con su asignación
      if (finalDate) {
        const assignedHymns = await hymnService.getHymnsWithAssignments(finalDate)
        const assignedHymn = assignedHymns.find(h => h.id === id)
        if (assignedHymn) {
          return assignedHymn as HymnWithAssignment
        }
      }
      
      // Si no hay asignación o no se encontró, retornar el himno básico con los updates aplicados
      return {
        ...updatedHymn,
        assignedDate: finalDate || null,
        order: updates.order !== undefined ? updates.order : hymn.order
      } as HymnWithAssignment
    },

    createHymn: async (hymn: Omit<Hymn, 'id' | 'created_at' | 'updated_at'>): Promise<AssignedHymn> => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
      }
      const createdHymn = await hymnService.createHymn(hymn)
      return {
        ...createdHymn,
        collection: null,
        topic: null,
        assignedDate: null,
        order: null
      } as AssignedHymn
    },

    deleteHymn: async (id: number): Promise<void> => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
      }
      return hymnService.deleteHymn(id)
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
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
      }

      console.log('updateSpeaker called with:', { id, updates })

      // Obtener el discursante actual con todas sus asignaciones para verificar su estado actual
      const currentSpeakers = await speakerService.getSpeakersWithAllAssignments()
      const speaker = currentSpeakers.find(s => s.id === id)
      if (!speaker) throw new Error('Speaker not found')

      // Si hay assignedDate, necesitamos manejar la asignación a agenda
      if (updates.assignedDate !== undefined) {
        if (updates.assignedDate === null) {
          // Remover de agenda - usar la fecha actual del speaker
          console.log('Removing speaker from agenda')
          const currentAgenda = speaker.assignedDate ? await agendaService.getAgendaByDate(speaker.assignedDate) : null
          if (currentAgenda) {
            await speakerService.removeFromAgenda(id, currentAgenda.id)
          }
        } else {
          // Asignar o actualizar en agenda
          let agenda = await agendaService.getAgendaByDate(updates.assignedDate)
          console.log('Agenda found:', agenda)

          // Crear agenda si no existe
          if (!agenda) {
            console.log('Creating new agenda for date:', updates.assignedDate)
            const settings = await appSettingsService.getSettings()
            agenda = await agendaService.createAgenda({
              date: updates.assignedDate,
              conducting_id: null,
              presiding_id: null,
              meeting_type: null,
              unit_type: settings?.default_unit_type || 'barrio',
              asuntos_barrio: false,
              asuntos_estaca: false,
              domingo_testimonios: false
            })
            console.log('Agenda created:', agenda)
          }

          if (agenda) {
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
        // Usar la assignedDate de updates si existe, sino usar la actual del speaker
        const dateToUse = updates.assignedDate !== undefined ? updates.assignedDate : speaker.assignedDate
        const agenda = dateToUse ? await agendaService.getAgendaByDate(dateToUse) : null
        if (agenda) {
          await speakerService.updateSpeakerInAgenda(id, agenda.id, { topic, link })
        }
      }

      // Manejar order si está en updates y hay assignedDate
      if (order !== undefined) {
        const dateToUse = updates.assignedDate !== undefined ? updates.assignedDate : speaker.assignedDate
        const agenda = dateToUse ? await agendaService.getAgendaByDate(dateToUse) : null
        if (agenda) {
          await speakerService.updateSpeakerOrder(id, agenda.id, order || null)
        }
      }

      if (Object.keys(speakerUpdates).length > 0) {
        return speakerService.updateSpeaker(id, speakerUpdates) as Promise<SpeakerWithAssignment>
      }

      // Retornar el discursante actualizado con la información de asignación correcta
      const speakers = await speakerService.getSpeakers()
      const updatedSpeaker = speakers.find(s => s.id === id)
      if (!updatedSpeaker) throw new Error('Speaker not found')

      // Determinar la fecha final para buscar la asignación
      const finalDate = updates.assignedDate !== undefined ? updates.assignedDate : speaker.assignedDate

      // Si hay una assignedDate, obtener el discursante con su asignación
      if (finalDate) {
        const assignedSpeakers = await speakerService.getSpeakersWithAssignments(finalDate)
        const assignedSpeaker = assignedSpeakers.find(s => s.id === id)
        if (assignedSpeaker) {
          return assignedSpeaker as SpeakerWithAssignment
        }
      }

      // Si no hay asignación o no se encontró, retornar el discursante básico con los updates aplicados
      return {
        ...updatedSpeaker,
        assignedDate: finalDate || null,
        order: updates.order !== undefined ? updates.order : speaker.order,
        topic: updates.topic !== undefined ? updates.topic : speaker.topic,
        link: updates.link !== undefined ? updates.link : speaker.link
      } as SpeakerWithAssignment
    },

    createSpeaker: async (speaker: Omit<Speaker, 'id' | 'created_at' | 'updated_at'>): Promise<Speaker> => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
      }
      return speakerService.createSpeaker(speaker)
    },

    deleteSpeaker: async (id: number): Promise<void> => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
      }
      return speakerService.deleteSpeaker(id)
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
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
      }
      return agendaService.createAgenda(agenda)
    },
    updateAgenda: async (id: number, updates: any) => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
      }
      return agendaService.updateAgenda(id, updates)
    },
    deleteAgenda: async (id: number) => {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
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
  },

  // CollectionService wrapper
  collection: {
    getCollections: async () => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return collectionService.getCollections()
    }
  },

  // TopicService wrapper
  topic: {
    getTopics: async () => {
      if (!isSupabaseConfigured()) {
        console.warn('Supabase not configured, returning empty array')
        return []
      }
      return topicService.getTopics()
    }
  }
}