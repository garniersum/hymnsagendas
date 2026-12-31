import { supabase } from '../lib/supabase'
import { Hymn, HymnWithRelations, AssignedHymn, HymnOrder } from '../types'

// Helper function to check if Supabase is configured
const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
  }
}

export const hymnService = {
  // Obtener todos los himnos
  getHymns: async (): Promise<HymnWithRelations[]> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('hymns')
      .select(`
        *,
        hymn_collections(collection),
        hymn_topics(topic)
      `)
      .order('number', { ascending: true })

    if (error) throw error
    return (data || []).map(hymn => ({
      ...hymn,
      collection: (hymn as any).hymn_collections?.collection || null,
      topic: (hymn as any).hymn_topics?.topic || null
    }))
  },

  // Obtener todos los himnos con sus asignaciones (futuras y pasadas)
  getHymnsWithAllAssignments: async (): Promise<AssignedHymn[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]
    
const { data, error } = await supabase!
  .from('hymns')
  .select(`
    *,
    hymn_collections(collection),
    hymn_topics(topic),
    agenda_hymns(
      order,
      agendas!inner(date)
    )
  `)
  .order('number', { ascending: true })

    if (error) throw error

    const hymnsWithAssignments: AssignedHymn[] = []
    
    for (const hymn of data || []) {
      const assignments = (hymn as any).agenda_hymns || []
      
      if (assignments.length === 0) {
        // Himno sin asignación
        hymnsWithAssignments.push({
          ...hymn,
          collection: (hymn as any).hymn_collections?.collection || null,
          topic: (hymn as any).hymn_topics?.topic || null,
          assignedDate: null,
          order: null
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
          hymnsWithAssignments.push({
            ...hymn,
            collection: (hymn as any).hymn_collections?.collection || null,
            topic: (hymn as any).hymn_topics?.topic || null,
            assignedDate: relevantAssignment.agendas.date,
            order: relevantAssignment.order
          })
        } else {
          // Fallback: sin asignación
          hymnsWithAssignments.push({
            ...hymn,
            collection: (hymn as any).hymn_collections?.collection || null,
            topic: (hymn as any).hymn_topics?.topic || null,
            assignedDate: null,
            order: null
          })
        }
      }
    }

    return hymnsWithAssignments
  },

  // Obtener himnos con asignaciones para una fecha específica
  getHymnsWithAssignments: async (date: string): Promise<AssignedHymn[]> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('hymns')
      .select(`
        *,
        hymn_collections(collection),
        hymn_topics(topic),
        agenda_hymns!inner(
          order,
          agendas!inner(date)
        )
      `)
      .eq('agenda_hymns.agendas.date', date)
      .order('number', { ascending: true })

    if (error) throw error

    return (data || []).map(hymn => ({
      ...hymn,
      collection: (hymn as any).hymn_collections?.collection || null,
      topic: (hymn as any).hymn_topics?.topic || null,
      assignedDate: date,
      order: (hymn as any).agenda_hymns[0]?.order || null
    }))
  },

  // Obtener himnos disponibles (sin asignación futura)
  getAvailableHymns: async (): Promise<HymnWithRelations[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]

    const { data, error } = await supabase!
      .from('hymns')
      .select(`
        *,
        hymn_collections(collection),
        hymn_topics(topic),
        agenda_hymns(
          agendas!inner(date)
        )
      `)
      .order('number', { ascending: true })

    if (error) throw error

    return (data || []).map(hymn => ({
      ...hymn,
      collection: (hymn as any).hymn_collections?.collection || null,
      topic: (hymn as any).hymn_topics?.topic || null
    })).filter(hymn => {
      const assignments = (hymn as any).agenda_hymns || []
      return !assignments.some((a: any) => a.agendas.date >= today)
    })
  },

  // Obtener himnos usados (con asignación pasada)
  getUsedHymns: async (): Promise<AssignedHymn[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]

    const { data, error } = await supabase!
      .from('hymns')
      .select(`
        *,
        hymn_collections(collection),
        hymn_topics(topic),
        agenda_hymns!inner(
          order,
          agendas!inner(date)
        )
      `)
      .order('number', { ascending: true })

    if (error) throw error

    const usedHymns: AssignedHymn[] = []

    for (const hymn of data || []) {
      const assignments = (hymn as any).agenda_hymns || []
      for (const assignment of assignments) {
        if (assignment.agendas.date < today) {
          usedHymns.push({
            ...hymn,
            collection: (hymn as any).hymn_collections?.collection || null,
            topic: (hymn as any).hymn_topics?.topic || null,
            assignedDate: assignment.agendas.date,
            order: assignment.order
          })
        }
      }
    }

    return usedHymns
  },

  // Obtener himnos programados (con asignación futura)
  getScheduledHymns: async (): Promise<AssignedHymn[]> => {
    checkSupabaseConfig()
    const today = new Date().toISOString().split('T')[0]

    const { data, error } = await supabase!
      .from('hymns')
      .select(`
        *,
        hymn_collections(collection),
        hymn_topics(topic),
        agenda_hymns!inner(
          order,
          agendas!inner(date)
        )
      `)
      .order('number', { ascending: true })

    if (error) throw error

    const scheduledHymns: AssignedHymn[] = []

    for (const hymn of data || []) {
      const assignments = (hymn as any).agenda_hymns || []
      for (const assignment of assignments) {
        if (assignment.agendas.date >= today) {
          scheduledHymns.push({
            ...hymn,
            collection: (hymn as any).hymn_collections?.collection || null,
            topic: (hymn as any).hymn_topics?.topic || null,
            assignedDate: assignment.agendas.date,
            order: assignment.order
          })
        }
      }
    }

    return scheduledHymns
  },

  // Asignar himno a agenda
  assignToAgenda: async (hymnId: number, agendaId: number, order: HymnOrder | null): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_hymns')
      .insert({
        hymn_id: hymnId,
        agenda_id: agendaId,
        order: order
      })

    if (error) throw error
  },



  // Remover himno de agenda
  removeFromAgenda: async (hymnId: number, agendaId: number): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_hymns')
      .delete()
      .eq('hymn_id', hymnId)
      .eq('agenda_id', agendaId)

    if (error) throw error
  },

  // Crear nuevo himno
  createHymn: async (hymn: Omit<Hymn, 'id' | 'created_at' | 'updated_at'>): Promise<Hymn> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('hymns')
      .insert(hymn)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Actualizar himno
  updateHymn: async (id: number, updates: Partial<Omit<Hymn, 'id' | 'created_at' | 'updated_at'>>): Promise<Hymn> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('hymns')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Actualizar orden de himno en agenda específica
  updateHymnInAgenda: async (hymnId: number, agendaId: number, order: HymnOrder | null): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('agenda_hymns')
      .update({ order })
      .eq('hymn_id', hymnId)
      .eq('agenda_id', agendaId)

    if (error) throw error
  },

  // Eliminar himno
  deleteHymn: async (id: number): Promise<void> => {
    checkSupabaseConfig()
    const { error } = await supabase!
      .from('hymns')
      .delete()
      .eq('id', id)

    if (error) throw error
  }
}