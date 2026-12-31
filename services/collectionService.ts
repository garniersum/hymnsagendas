import { supabase } from '../lib/supabase'
import { HymnCollection } from '../types'

// Helper function to check if Supabase is configured
const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
  }
}

export const collectionService = {
  // Obtener todas las colecciones
  getCollections: async (): Promise<HymnCollection[]> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('hymn_collections')
      .select('*')
      .order('collection', { ascending: true })

    if (error) throw error
    return data || []
  }
}
