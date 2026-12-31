import { supabase } from '../lib/supabase'
import { Leader } from '../types'

export type UnitLeaderScope = 'unit' | 'stake'
export type UnitLeaderRole =
  | 'unit_presiding'
  | 'unit_first_counsellor'
  | 'unit_second_counsellor'
  | 'stake_president'
  | 'stake_first_counsellor'
  | 'stake_second_counsellor'

// Helper function to check if Supabase is configured
const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
  }
}

const isLeader = (value: unknown): value is Leader =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  typeof value.id === 'number' &&
  'name' in value &&
  typeof value.name === 'string' &&
  'role' in value &&
  (typeof value.role === 'string' || value.role === null) &&
  'is_active' in value &&
  typeof value.is_active === 'boolean'

export const leaderService = {
  getLeaders: async (): Promise<Leader[]> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .from('leaders')
      .select('*')
      .eq('is_active', true)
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
  },

  saveUnitLeader: async (
    scope: UnitLeaderScope,
    role: UnitLeaderRole,
    name: string,
  ): Promise<Leader | null> => {
    checkSupabaseConfig()
    const value = name.trim()
    const { data: existing, error: lookupError } = await supabase!
      .from('leaders')
      .select('*')
      .eq('unit_scope', scope)
      .eq('role', role)
      .eq('is_active', true)
      .maybeSingle()

    if (lookupError) throw lookupError
    if (!existing && !value) return null
    if (existing) {
      if (existing.name !== value) {
        throw new Error('Use the relief action to replace an active leader without changing agenda history.')
      }
      return existing
    }

    const now = new Date()
    const effectiveFrom = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-')
    const { data, error } = await supabase!
      .from('leaders')
      .insert({ name: value, role, unit_scope: scope, is_active: true, effective_from: effectiveFrom })
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  renameActiveUnitLeader: async (
    scope: UnitLeaderScope,
    role: UnitLeaderRole,
    name: string,
  ): Promise<Leader> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .rpc('rename_active_unit_leader', {
        p_scope: scope,
        p_role: role,
        p_name: name.trim(),
      })
      .single()

    if (error) throw error
    if (!isLeader(data)) throw new Error('Supabase returned an invalid leader record after the name update.')
    return data
  },

  replaceUnitLeader: async (
    scope: UnitLeaderScope,
    role: UnitLeaderRole,
    name: string,
    effectiveDate: string,
  ): Promise<Leader> => {
    checkSupabaseConfig()
    const { data, error } = await supabase!
      .rpc('replace_unit_leader', {
        p_scope: scope,
        p_role: role,
        p_name: name.trim(),
        p_effective_date: effectiveDate,
      })
      .single()

    if (error) throw error
    if (!isLeader(data)) throw new Error('Supabase returned an invalid leader record after the relief.')
    return data
  }
}
