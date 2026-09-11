# Gestor de Himnos y Discursantes

Aplicación Next.js para gestionar himnos y discursantes de reuniones religiosas con base de datos Supabase.

## Características

- Gestión de himnos con asignación de orden y fechas
- Gestión de discursantes con temas, sexo y enlaces
- Creación de agendas completas con himnos y discursantes
- Interfaz móvil optimizada
- Base de datos Supabase para persistencia de datos
- Soporte para múltiples tipos de reuniones (Barrio, Rama, Estaca, Distrito)

## Configuración

### 1. Configurar Supabase

1. Crea un proyecto en [Supabase](https://supabase.com)
2. Ve a Settings > API y copia tu Project URL y anon key
3. Ejecuta el script SQL en `supabase/schema.sql` en el SQL Editor de Supabase
4. Crea un archivo `.env.local` en la raíz del proyecto con:

```env
NEXT_PUBLIC_SUPABASE_URL=tu_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Ejecutar el servidor de desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) con tu navegador.

## Estructura del Proyecto

- `app/` - Páginas y componentes de Next.js
- `components/` - Componentes React reutilizables
- `lib/` - Utilidades y configuración de Supabase
- `services/` - Servicios de datos (API layer)
- `types.ts` - Definiciones de TypeScript
- `supabase/schema.sql` - Esquema de base de datos

## Scripts Disponibles

- `npm run dev` - Inicia servidor de desarrollo
- `npm run build` - Construye para producción
- `npm start` - Inicia servidor de producción
- `npm run lint` - Ejecuta ESLint

## Tecnologías

- Next.js 16
- React 19
- Supabase
- Tailwind CSS
- TypeScript
- shadcn/ui