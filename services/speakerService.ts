import { supabase } from '../lib/supabase'
import { Speaker, AssignedSpeaker, SpeakerOrder } from '../types'

// Helper function to check if Supabase is configured
const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
  }
}

export const speakerService = {
  // Obtener todos los discursantes
  getSpeakers: async (): Promise<Speaker[]> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('speakers')
      .select('*')
      .order('name', { ascending: true })

    if (error) throw error
    return data || []
  },

  // Obtener todos los discursantes con sus asignaciones (futuras y pasadas)
  getSpeakersWithAllAssignments: async (): Promise<AssignedSpeaker[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase!
      .from('speakers')
      .select(`
        *,
        agenda_speakers(
          order,
          topic,
          link,
          agendas!inner(date)
        )
      `)
      .order('name', { ascending: true })

    if (error) throw error

    const speakersWithAssignments: AssignedSpeaker[] = []
    
    for (const speaker of data || []) {
      const assignments = (speaker as any).agenda_speakers || []
      
      if (assignments.length === 0) {
        // Discursante sin asignación
        speakersWithAssignments.push({
          ...speaker,
          assignedDate: null,
          order: null,
          topic: null,
          link: null
        })
      } else {
        // Encontrar la asignación más relevante
        // Prioridad: asignación futura más cercana, luego asignación pasada más reciente
        const futureAssignments = assignments.filter((a: any) => a.agendas.date >= today)
        const pastAssignments = assignments.filter((a: any) => a.agendas.date < today)
        
        let relevantAssignment
        if (futureAssignments.length > 0) {
          // Tomar la asignación futura más cercana
          futureAssignments.sort((a: any, b: any) => new Date(a.agendas.date).getTime() - new Date(b.agendas.date).getTime())
          relevantAssignment = futureAssignments[0]
        } else if (pastAssignments.length > 0) {
          // Tomar la asignación pasada más reciente
          pastAssignments.sort((a: any, b: any) => new Date(b.agendas.date).getTime() - new Date(a.agendas.date).getTime())
          relevantAssignment = pastAssignments[0]
        }
        
        if (relevantAssignment) {
          speakersWithAssignments.push({
            ...speaker,
            assignedDate: relevantAssignment.agendas.date,
            order: relevantAssignment.order,
            topic: relevantAssignment.topic || null,
            link: relevantAssignment.link || null
          })
        } else {
          // Fallback: sin asignación
          speakersWithAssignments.push({
            ...speaker,
            assignedDate: null,
            order: null,
            topic: null,
            link: null
          })
        }
      }
    }

    return speakersWithAssignments
  },

  // Obtener discursantes con asignaciones para una fecha específica
  getSpeakersWithAssignments: async (date: string): Promise<AssignedSpeaker[]> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('speakers')
      .select(`
        *,
        agenda_speakers!inner(
          order,
          topic,
          link,
          agendas!inner(date)
        )
      `)
      .eq('agenda_speakers.agendas.date', date)
      .order('name', { ascending: true })

    if (error) throw error

    return (data || []).map(speaker => ({
      ...speaker,
      assignedDate: date,
      order: (speaker as any).agenda_speakers[0]?.order || null,
      topic: (speaker as any).agenda_speakers[0]?.topic || null,
      link: (speaker as any).agenda_speakers[0]?.link || null
    }))
  },

  // Obtener discursantes disponibles (sin asignación futura)
  getAvailableSpeakers: async (): Promise<Speaker[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase!
      .from('speakers')
      .select(`
        *,
        agenda_speakers(
          agendas!inner(date)
        )
      `)
      .order('name', { ascending: true })

    if (error) throw error

    return (data || []).filter(speaker => {
      const assignments = (speaker as any).agenda_speakers || []
      return !assignments.some((a: any) => a.agendas.date >= today)
    })
  },

  // Obtener discursantes usados (con asignación pasada)
  getUsedSpeakers: async (): Promise<AssignedSpeaker[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase!
      .from('speakers')
      .select(`
        *,
        agenda_speakers!inner(
          order,
          agendas!inner(date)
        )
      `)
      .order('name', { ascending: true })

    if (error) throw error

    const usedSpeakers: AssignedSpeaker[] = []
    
    for (const speaker of data || []) {
      const assignments = (speaker as any).agenda_speakers || []
      for (const assignment of assignments) {
        if (assignment.agendas.date < today) {
          usedSpeakers.push({
            ...speaker,
            assignedDate: assignment.agendas.date,
            order: assignment.order,
            topic: assignment.topic || null,
            link: assignment.link || null
          })
        }
      }
    }

    return usedSpeakers
  },

  // Obtener discursantes programados (con asignación futura)
  getScheduledSpeakers: async (): Promise<AssignedSpeaker[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase!
      .from('speakers')
      .select(`
        *,
        agenda_speakers!inner(
          order,
          agendas!inner(date)
        )
      `)
      .order('name', { ascending: true })

    if (error) throw error

    const scheduledSpeakers: AssignedSpeaker[] = []
    
    for (const speaker of data || []) {
      const assignments = (speaker as any).agenda_speakers || []
      for (const assignment of assignments) {
        if (assignment.agendas.date >= today) {
          scheduledSpeakers.push({
            ...speaker,
            assignedDate: assignment.agendas.date,
            order: assignment.order,
            topic: assignment.topic || null,
            link: assignment.link || null
          })
        }
      }
    }

    return scheduledSpeakers
  },

  // Asignar discursante a agenda
  assignToAgenda: async (speakerId: number, agendaId: number, order: SpeakerOrder | null): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_speakers')
      .insert({
        speaker_id: speakerId,
        agenda_id: agendaId,
        order: order
      })

    if (error) throw error
  },

  // Actualizar orden de discursante en agenda
  updateSpeakerOrder: async (speakerId: number, agendaId: number, order: SpeakerOrder | null): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_speakers')
      .update({ order })
      .eq('speaker_id', speakerId)
      .eq('agenda_id', agendaId)

    if (error) throw error
  },

  // Remover discursante de agenda
  removeFromAgenda: async (speakerId: number, agendaId: number): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_speakers')
      .delete()
      .eq('speaker_id', speakerId)
      .eq('agenda_id', agendaId)

    if (error) throw error
  },

  // Crear nuevo discursante
  createSpeaker: async (speaker: Omit<Speaker, 'id' | 'created_at' | 'updated_at'>): Promise<Speaker> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('speakers')
      .insert(speaker)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Actualizar discursante (solo campos básicos de la tabla speakers)
  updateSpeaker: async (id: number, updates: Partial<Omit<Speaker, 'id' | 'created_at' | 'updated_at'>>): Promise<Speaker> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('speakers')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Actualizar tema y link de discursante en agenda específica
  updateSpeakerInAgenda: async (speakerId: number, agendaId: number, updates: { topic?: string | null; link?: string | null }): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_speakers')
      .update(updates)
      .eq('speaker_id', speakerId)
      .eq('agenda_id', agendaId)

    if (error) throw error
  },

  // Eliminar discursante
  deleteSpeaker: async (id: number): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('speakers')
      .delete()
      .eq('id', id)

    if (error) throw error
  }
}