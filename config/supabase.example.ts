// Configuración de ejemplo para Supabase
// 
// IMPORTANTE: Este archivo es solo para referencia. 
// Para configurar Supabase en tu proyecto:
//
// 1. Crea un archivo .env.local en la raíz del proyecto
// 2. Agrega las siguientes variables:
//    NEXT_PUBLIC_SUPABASE_URL=tu_project_url_de_supabase
//    NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_de_supabase
//
// 3. Para obtener estas credenciales:
//    - Ve a https://supabase.com
//    - Crea un nuevo proyecto o selecciona uno existente
//    - Ve a Settings > API
//    - Copia el Project URL y anon key
//
// 4. Ejecuta el script SQL en supabase/schema.sql en el SQL Editor de Supabase

export const supabaseConfig = {
  url: 'your_supabase_project_url',
  anonKey: 'your_supabase_anon_key'
}