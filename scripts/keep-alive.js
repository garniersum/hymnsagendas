import { createClient } from '@supabase/supabase-js'

// Configuración desde variables de entorno
const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY
const ownerId = process.env.SUPABASE_KEEPALIVE_OWNER_ID

if (!supabaseUrl || !supabaseKey || !ownerId) {
  console.error('❌ Error: SUPABASE_URL, SUPABASE_SECRET_KEY y SUPABASE_KEEPALIVE_OWNER_ID son requeridos')
  process.exit(1)
}

if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ownerId)) {
  console.error('❌ Error: SUPABASE_KEEPALIVE_OWNER_ID debe ser un UUID válido')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function keepAlive() {
  try {
    console.log('🔄 Iniciando keep-alive...')
    console.log(`📅 Fecha: ${new Date().toISOString()}`)
    
    // Generar datos random
    const randomName = `Discursante Temporal ${Date.now()}`
    const sexo = Math.random() > 0.5 ? 'Hombre' : 'Mujer'
    
    console.log(`👤 Creando speaker: ${randomName} (${sexo})`)
    
    // 1. Agregar discursante (solo name y sexo)
    const { data: speaker, error: insertError } = await supabase
      .from('speakers')
      .insert({
        name: randomName,
        sexo,
        owner_id: ownerId
      })
      .select()
      .single()
    
    if (insertError) {
      console.error('❌ Error al insertar speaker:', insertError)
      throw insertError
    }
    
    console.log(`✅ Discursante agregado: ${speaker.name} (ID: ${speaker.id}, Sexo: ${speaker.sexo})`)
    
    // 2. Eliminar el mismo discursante
    const { error: deleteError } = await supabase
      .from('speakers')
      .delete()
      .eq('id', speaker.id)
      .eq('owner_id', ownerId)
    
    if (deleteError) {
      console.error('❌ Error al eliminar speaker:', deleteError)
      throw deleteError
    }
    
    console.log(`✅ Discursante eliminado: ${speaker.name} (ID: ${speaker.id})`)
    console.log('✨ Keep-alive completado exitosamente')
  } catch (error) {
    console.error('❌ Error en keep-alive:', error)
    process.exit(1)
  }
}

keepAlive()