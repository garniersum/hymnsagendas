import { supabase } from '../lib/supabase'
import { AppSettings } from '../types'

// Helper function to check if Supabase is configured
const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
  }
}

const getCurrentUserId = async (): Promise<string> => {
  checkSupabaseConfig()
  const { data, error } = await supabase!.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('You must be signed in to access unit settings.')
  return data.user.id
}

export const appSettingsService = {
  // Obtener configuración de la aplicación (siempre debería haber una sola fila)
  getSettings: async (): Promise<AppSettings | null> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('app_settings')
      .select('*')
      .single()

    if (error) {
      if (error.code === 'PGRST116') return null // No rows found
      throw error
    }
    return data
  },

  // Actualizar el tipo de unidad por defecto
  updateUnitType: async (unitType: 'barrio' | 'rama' | 'estaca' | 'distrito'): Promise<AppSettings> => {
    checkSupabaseConfig()
    const userId = await getCurrentUserId()
    const { data, error } = await supabase!
      .from('app_settings')
      .update({ default_unit_type: unitType })
      .eq('owner_id', userId)
      .select('*')
      .single()

    if (error) throw error
    return data
  },

  updateUnitName: async (field: 'barrio_name' | 'stake_name', value: string): Promise<AppSettings> => {
    checkSupabaseConfig()
    const userId = await getCurrentUserId()
    const { data, error } = await supabase!
      .from('app_settings')
      .update({ [field]: value })
      .eq('owner_id', userId)
      .select('*')
      .single()

    if (error) throw error
    return data
  }
}
