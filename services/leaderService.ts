import { supabase } from '../lib/supabase'
import { Leader } from '../types'

// Helper function to check if Supabase is configured
const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your .env.local file.')
  }
}

export const leaderService = {
  // Obtener todos los leaders
getLeaders: async (): Promise<Leader[]> => {
  checkSupabaseConfig()
  const { data, error } = await supabase!
    .from('leaders')
    .select('*')
    .eq('is_active', true)  // Agregar este filtro
    .order('name', { ascending: true })

  if (error) throw error
  return data || []
},

  // Obtener leader por ID
  getLeaderById: async (id: number): Promise<Leader | null> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('leaders')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (error) {
      if (error.code === 'PGRST116') return null // No rows found
      throw error
    }
    return data
  }
}
