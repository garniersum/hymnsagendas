import { supabase } from '../lib/supabase'
import { HymnTopic } from '../types'

// Helper function to check if Supabase is configured
const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
  }
}

export const topicService = {
  // Obtener todos los temas
  getTopics: async (): Promise<HymnTopic[]> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('hymn_topics')
      .select('*')
      .order('topic', { ascending: true })

    if (error) throw error
    return data || []
  }
}
