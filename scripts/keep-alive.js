const { createClient } = require('@supabase/supabase-js')

// Configuración desde variables de entorno
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY son requeridos')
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
        sexo: sexo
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