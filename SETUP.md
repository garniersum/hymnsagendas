# Configuración del Proyecto con Supabase

## Resumen de Cambios Realizados

El proyecto ha sido migrado exitosamente de datos mock a una implementación completa con Supabase:

### ✅ Completado:
1. **Limpieza de configuración de Vite** - Eliminados archivos de Vite, manteniendo solo Next.js
2. **Instalación de Supabase** - Agregada dependencia `@supabase/supabase-js`
3. **Esquema de base de datos** - Creado con migraciones versionadas en `supabase/migrations/`
4. **Servicios de datos** - Implementados:
   - `services/hymnService.ts` - Gestión de himnos
   - `services/speakerService.ts` - Gestión de discursantes  
   - `services/agendaService.ts` - Gestión de agendas
   - `services/apiService.ts` - Wrapper para compatibilidad con componentes existentes
5. **Actualización de componentes** - Migrados todos los componentes para usar la nueva API
6. **Limpieza de dependencias** - Eliminadas dependencias innecesarias de Vite y pnpm
7. **Documentación** - Actualizado README.md con instrucciones de configuración

## Pasos para Configurar Supabase

### 1. Crear Proyecto en Supabase

1. Ve a [https://supabase.com](https://supabase.com)
2. Crea una cuenta o inicia sesión
3. Crea un nuevo proyecto (New Project)
4. Espera a que el proyecto se cree (toma 1-2 minutos)

### 2. Configurar Base de Datos

1. Para desarrollo local, ejecuta `npx supabase start`
2. Aplica el estado inicial con `npx supabase db reset`
3. Las migraciones se toman desde `supabase/migrations/`
4. El catálogo compartido se carga desde `supabase/catalog-seed.sql`
5. La configuración mínima se carga desde `supabase/seed.sql`

### 3. Obtener Credenciales

1. Ve a **Settings** > **API** en tu proyecto Supabase
2. Copia el **Project URL**
3. Copia la **publishable key** (`sb_publishable_...`)

### 4. Configurar Variables de Entorno

Crea un archivo `.env.local` en la raíz del proyecto con el siguiente contenido:

```env
NEXT_PUBLIC_SUPABASE_URL=tu_project_url_copiado
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

**Ejemplo:**
```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Las tareas automáticas de GitHub Actions que mantienen activo Supabase requieren los secretos de repositorio `SUPABASE_URL`, `SUPABASE_SECRET_KEY` y `SUPABASE_KEEPALIVE_OWNER_ID` (UUID de la cuenta dueña de los datos de mantenimiento). La secret key tiene privilegios elevados: guárdala únicamente en GitHub Actions Secrets y nunca en `.env.local` con prefijo `NEXT_PUBLIC_`, en el navegador ni en el repositorio.

### 5. Reiniciar el Servidor

Después de crear el archivo `.env.local`, reinicia el servidor:

```bash
npm run dev
```

## Estructura de Base de Datos

El esquema incluye las siguientes tablas:

### Tablas Principales:
- **hymns** - Himnos con número y título
- **speakers** - Discursantes con nombre, tema, sexo y enlaces
- **agendas** - Agendas con fecha, dirigente, presidente y configuraciones

### Tablas de Relación:
- **agenda_hymns** - Asignación de himnos a agendas con orden
- **agenda_speakers** - Asignación de discursantes a agendas con orden

### Características del Esquema:
- Triggers automáticos para `updated_at`
- Índices para optimizar consultas
- Restricciones de integridad referencial
- Datos iniciales de 24 himnos y 19 discursantes

## Funcionalidades Implementadas

### Servicios de Himnos:
- ✅ Obtener todos los himnos
- ✅ Obtener himnos disponibles (sin asignación futura)
- ✅ Obtener himnos programados (con asignación futura)
- ✅ Obtener himnos usados (con asignación pasada)
- ✅ Asignar himno a agenda
- ✅ Actualizar orden de himno
- ✅ Remover himno de agenda
- ✅ CRUD básico de himnos

### Servicios de Discursantes:
- ✅ Obtener todos los discursantes
- ✅ Obtener discursantes disponibles
- ✅ Obtener discursantes programados
- ✅ Obtener discursantes usados
- ✅ Asignar discursante a agenda
- ✅ Actualizar orden de discursante
- ✅ Remover discursante de agenda
- ✅ CRUD básico de discursantes

### Servicios de Agendas:
- ✅ Obtener todas las agendas
- ✅ Obtener agenda por fecha
- ✅ Obtener agenda completa con detalles
- ✅ Crear nueva agenda
- ✅ Actualizar agenda
- ✅ Eliminar agenda
- ✅ Obtener agendas futuras y pasadas

## Manejo de Errores

La implementación incluye manejo robusto de errores:

1. **Validación de configuración**: Verifica que Supabase esté configurado antes de intentar operaciones
2. **Mensajes de error claros**: Indica cuando faltan credenciales
3. **Fallback seguro**: Retorna arrays vacíos cuando Supabase no está configurado
4. **Logging**: Muestra advertencias en consola para debugging

## Scripts Disponibles

```bash
npm run dev      # Inicia servidor de desarrollo
npm run build    # Construye para producción
npm start        # Inicia servidor de producción
npm run lint     # Ejecuta ESLint
```

## Pruebas

Para verificar que todo funciona correctamente:

1. **Verificar conexión**: 
   - Abre http://localhost:3000
   - Deberías ver la aplicación sin errores de consola

2. **Verificar datos**:
   - Navega a la sección "Himnos"
   - Deberías ver los 24 himnos iniciales
   - Navega a la sección "Discursantes"
   - Deberías ver los 19 discursantes iniciales

3. **Verificar operaciones**:
   - Intenta asignar un himno a una fecha
   - Intenta asignar un discursante a una fecha
   - Verifica que los datos persistan al recargar

## Solución de Problemas

### Error: "Supabase not configured"
**Solución**: Asegúrate de que `.env.local` incluya `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

### Error: "Failed to fetch data"
**Solución**: 
- Verifica que el Project URL sea correcto
- Verifica que la publishable key sea correcta
- Asegúrate de haber ejecutado el script SQL en Supabase

### Los datos no persisten
**Solución**:
- Verifica que las tablas se hayan creado correctamente en Supabase
- Revisa el SQL Editor para ver si hay errores en la ejecución
- Verifica que las políticas RLS (Row Level Security) permitan el acceso

## Próximos Pasos Sugeridos

1. **Autenticación**: Implementar autenticación de usuarios con Supabase Auth
2. **RLS Policies**: Configurar políticas de seguridad para controlar acceso
3. **Realtime**: Agregar suscripciones en tiempo real para colaboración
4. **Storage**: Implementar almacenamiento de archivos para audio/presentaciones
5. **Testing**: Agregar pruebas unitarias y de integración
6. **Deploy**: Configurar despliegue en Vercel u otra plataforma

## Soporte

Si encuentras problemas:
1. Revisa la consola del navegador para errores
2. Revisa la consola del servidor para errores de backend
3. Verifica la configuración en el Dashboard de Supabase
4. Consulta la documentación de Supabase: https://supabase.com/docs