import { supabase } from '../lib/supabase'
import { Agenda, AgendaHymn, AgendaSpeaker, HymnOrder, SpeakerOrder } from '../types'

// Helper function to check if Supabase is configured
const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
  }
}

export const agendaService = {
  // Obtener todas las agendas
  getAgendas: async (): Promise<Agenda[]> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('agendas')
      .select('*')
      .order('date', { ascending: true })

    if (error) throw error
    return data || []
  },

  // Obtener agenda por fecha
  getAgendaByDate: async (date: string): Promise<Agenda | null> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('agendas')
      .select('*')
      .eq('date', date)
      .maybeSingle()

    if (error) {
      if (error.code === 'PGRST116') return null // No rows found
      throw error
    }
    return data
  },

  // Obtener agenda completa con himnos y discursantes
  getAgendaWithDetails: async (date: string): Promise<{
    agenda: Agenda | null
    hymns: AgendaHymn[]
    speakers: AgendaSpeaker[]
  }> => {
    checkSupabaseConfig()
    const [agendaResult, hymnsResult, speakersResult] = await Promise.all([
      supabase!.from('agendas').select('*').eq('date', date).maybeSingle(),
      supabase!
        .from('agenda_hymns')
        .select(`
          *,
          hymn (*)
        `)
        .eq('agenda_id', (await supabase!.from('agendas').select('id').eq('date', date).maybeSingle()).data?.id)
        .order('order', { ascending: true }),
      supabase!
        .from('agenda_speakers')
        .select(`
          *,
          speaker (*)
        `)
        .eq('agenda_id', (await supabase!.from('agendas').select('id').eq('date', date).maybeSingle()).data?.id)
        .order('order', { ascending: true })
    ])

    if (agendaResult.error && agendaResult.error.code !== 'PGRST116') {
      throw agendaResult.error
    }
    if (hymnsResult.error) throw hymnsResult.error
    if (speakersResult.error) throw speakersResult.error

    return {
      agenda: agendaResult.data || null,
      hymns: (hymnsResult.data || []).map(item => ({
        ...item,
        hymn: item.hymn
      })),
      speakers: (speakersResult.data || []).map(item => ({
        ...item,
        speaker: item.speaker
      }))
    }
  },

  // Crear nueva agenda
  createAgenda: async (agenda: Omit<Agenda, 'id' | 'created_at' | 'updated_at'>): Promise<Agenda> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('agendas')
      .insert(agenda)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Actualizar agenda
  updateAgenda: async (id: number, updates: Partial<Omit<Agenda, 'id' | 'created_at' | 'updated_at'>>): Promise<Agenda> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('agendas')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Eliminar agenda
  deleteAgenda: async (id: number): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agendas')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  // Añadir himno a agenda
  addHymnToAgenda: async (agendaId: number, hymnId: number, order: HymnOrder | null): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_hymns')
      .insert({
        agenda_id: agendaId,
        hymn_id: hymnId,
        order
      })

    if (error) throw error
  },

  // Actualizar himno en agenda
  updateHymnInAgenda: async (agendaId: number, hymnId: number, order: HymnOrder | null): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_hymns')
      .update({ order })
      .eq('agenda_id', agendaId)
      .eq('hymn_id', hymnId)

    if (error) throw error
  },

  // Remover himno de agenda
  removeHymnFromAgenda: async (agendaId: number, hymnId: number): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_hymns')
      .delete()
      .eq('agenda_id', agendaId)
      .eq('hymn_id', hymnId)

    if (error) throw error
  },

  // Añadir discursante a agenda
  addSpeakerToAgenda: async (agendaId: number, speakerId: number, order: SpeakerOrder | null): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_speakers')
      .insert({
        agenda_id: agendaId,
        speaker_id: speakerId,
        order
      })

    if (error) throw error
  },

  // Actualizar discursante en agenda
  updateSpeakerInAgenda: async (agendaId: number, speakerId: number, order: SpeakerOrder | null): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_speakers')
      .update({ order })
      .eq('agenda_id', agendaId)
      .eq('speaker_id', speakerId)

    if (error) throw error
  },

  // Remover discursante de agenda
  removeSpeakerFromAgenda: async (agendaId: number, speakerId: number): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_speakers')
      .delete()
      .eq('agenda_id', agendaId)
      .eq('speaker_id', speakerId)

    if (error) throw error
  },

  // Obtener agendas futuras
  getFutureAgendas: async (): Promise<Agenda[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase!
      .from('agendas')
      .select('*')
      .gte('date', today)
      .order('date', { ascending: true })

    if (error) throw error
    return data || []
  },

  // Obtener agendas pasadas
  getPastAgendas: async (): Promise<Agenda[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]
    
    const { data, error } = await supabase!
      .from('agendas')
      .select('*')
      .lt('date', today)
      .order('date', { ascending: false })

    if (error) throw error
    return data || []
  }
}