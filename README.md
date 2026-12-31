# Gestor de Himnos y Discursantes

Sistema web completo para la gestión de agendas de reuniones religiosas, diseñado específicamente para organizar himnos, discursantes y detalles de sacramentales de manera eficiente y persistente.

## 🎯 Descripción General

Esta aplicación facilita la planificación y organización de reuniones religiosas, permitiendo:

- **Gestión centralizada**: Administrar catálogos de himnos y discursantes
- **Planificación de agendas**: Crear agendas completas con asignación de roles
- **Persistencia de datos**: Base de datos en la nube con Supabase
- **Interfaz móvil**: Diseño optimizado para uso en dispositivos móviles
- **Organización temporal**: Clasificación por fechas y estados de asignación

## ✨ Características Principales

### 📚 Gestión de Himnos
- **Catálogo completo**: 25 himnos pre-cargados con números y títulos
- **Asignación por orden**: Primer himno, Sacramental, Intermedio, Himno final
- **Programación**: Asignación de himnos a fechas específicas
- **Historial**: Registro de himnos utilizados anteriormente
- **Búsqueda**: Filtrado por número o título
- **Interfaz mejorada**: Date picker personalizado para selección de fechas

### 👥 Gestión de Discursantes
- **Base de datos**: 20 discursantes pre-cargados con temas
- **Información detallada**: Nombre, tema, sexo, enlaces adicionales
- **Asignación secuencial**: Órdenes del 1 al 6 para organizar discursos
- **Programación**: Asignación de discursantes a fechas específicas
- **Búsqueda**: Filtrado por nombre
- **Interfaz mejorada**: Date picker personalizado para selección de fechas

### 📅 Gestión de Agendas
- **Creación completa**: Formulario para crear agendas con todos los detalles
- **Detalles de reunión**: Tipo, conductor, presidente, notas adicionales
- **Tipos de reunión**: Barrio, Rama, Estaca, Distrito
- **Elementos especiales**: Asuntos de barrio/estaca, domingo de testimonios
- **Lista de agendas**: Vista ordenada de todas las agendas creadas
- **Edición**: Modificación de agendas existentes
- **Iconografía**: Identificación visual con iconos de calendario

### 🎨 Interfaz de Usuario
- **Diseño móvil-first**: Optimizado para dispositivos móviles
- **Navegación intuitiva**: Barra de navegación inferior
- **Temas soportados**: Modo claro y oscuro
- **Componentes modernos**: UI basada en shadcn/ui
- **Animaciones**: Transiciones suaves y feedback visual
- **Drag & drop**: Reordenamiento de elementos mediante arrastre

## 🛠️ Tecnologías Utilizadas

### Frontend
- **Next.js 16.3.4**: Framework React con SSR y routing
- **React 19**: Biblioteca UI para interfaces interactivas
- **TypeScript 5**: Tipado estático para mayor seguridad
- **Tailwind CSS 4.1.18**: Framework CSS para estilos
- **react-datepicker**: Componente mejorado para selección de fechas

### Backend & Datos
- **Supabase**: Plataforma BaaS para base de datos y autenticación
- **PostgreSQL**: Base de datos relacional
- **API REST**: Servicios personalizados para manipulación de datos

### UI Components
- **shadcn/ui**: Biblioteca de componentes React
- **Radix UI**: Componentes accesibles y componibles
- **Lucide React**: Iconos modernos y consistentes

## 📊 Estructura de Base de Datos

### Tablas Principales

#### `hymns`
- `id`: Identificador único
- `number`: Número de himno (único)
- `title`: Título del himno
- `created_at`, `updated_at`: Timestamps

#### `speakers`
- `id`: Identificador único
- `name`: Nombre del discursante
- `topic`: Tema del discurso
- `sexo`: 'Hombre' o 'Mujer'
- `link`: Enlace adicional (opcional)
- `created_at`, `updated_at`: Timestamps

#### `agendas`
- `id`: Identificador único
- `date`: Fecha de la agenda (única)
- `conducting`: Quien dirige la reunión
- `presiding`: Quien preside la reunión
- `meeting_type`: Tipo de reunión
- `is_barrio`, `is_rama`, `is_estaca`, `is_distrito`: Flags de tipo
- `asuntos_barrio`, `asuntos_estaca`: Asuntos especiales
- `domingo_testimonios`: Domingo especial
- `tip`: Notas adicionales
- `created_at`, `updated_at`: Timestamps

#### `agenda_hymns` (Tabla de relación)
- `id`: Identificador único
- `agenda_id`: Referencia a agenda
- `hymn_id`: Referencia a himno
- `order`: Orden del himno (Primer himno, Sacramental, etc.)
- `created_at`, `updated_at`: Timestamps

#### `agenda_speakers` (Tabla de relación)
- `id`: Identificador único
- `agenda_id`: Referencia a agenda
- `speaker_id`: Referencia a discursante
- `order`: Orden del discurso (1-6)
- `created_at`, `updated_at`: Timestamps

### Índices y Optimizaciones
- Índices en campos frecuentemente consultados
- Triggers automáticos para `updated_at`
- Restricciones de integridad referencial
- Validaciones de datos a nivel de base de datos

## 🚀 Instalación y Configuración

### Prerrequisitos
- Node.js 18+
- npm o yarn
- Cuenta en Supabase

### Paso 1: Clonar el repositorio
```bash
git clone <tu-repositorio>
cd hymnsagendas
```

### Paso 2: Instalar dependencias
```bash
npm install
```

### Paso 3: Configurar Supabase

1. **Crear proyecto en Supabase**
   - Ve a [supabase.com](https://supabase.com)
   - Crea un nuevo proyecto
   - Espera a que el proyecto esté listo

2. **Configurar el esquema de base de datos**
   - Para iniciar Supabase localmente: `npx supabase start`
   - Aplica las migraciones desde `supabase/migrations/`
   - Los datos compartidos iniciales están en `supabase/catalog-seed.sql`
   - La configuración inicial mínima está en `supabase/seed.sql`

3. **Obtener credenciales**
   - Ve a Settings > API
   - Copia `Project URL` y la publishable key (`sb_publishable_...`)

4. **Configurar variables de entorno**
   - Crea archivo `.env.local` en la raíz:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=tu_project_url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

### Paso 4: Ejecutar la aplicación
```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## 📁 Estructura del Proyecto

```
hymnsagendas/
├── app/                          # Páginas Next.js
│   ├── globals.css              # Estilos globales
│   ├── layout.tsx               # Layout principal
│   └── page.tsx                 # Página de inicio
├── components/                   # Componentes React
│   ├── agenda-screen.tsx        # Pantalla de agendas
│   ├── hymns-screen.tsx         # Pantalla de himnos
│   ├── speakers-screen.tsx      # Pantalla de discursantes
│   ├── bottom-nav.tsx           # Navegación inferior
│   ├── agenda-items.tsx         # Items de agenda
│   ├── common.tsx               # Componentes comunes
│   └── icons.tsx                # Iconos personalizados
├── services/                     # Servicios de datos
│   ├── apiService.ts            # API unificada
│   ├── hymnService.ts           # Servicio de himnos
│   ├── speakerService.ts        # Servicio de discursantes
│   └── agendaService.ts         # Servicio de agendas
├── lib/                          # Utilidades
│   ├── supabase.ts              # Cliente Supabase
│   └── utils.ts                 # Funciones utilitarias
├── supabase/                     # Configuración Supabase
│   ├── migrations/              # Migraciones versionadas
│   ├── seed.sql                 # Configuración inicial mínima
│   └── catalog-seed.sql         # Catálogo compartido local
├── types.ts                      # Definiciones TypeScript
├── package.json                  # Dependencias
└── next.config.mjs              # Configuración Next.js
```

## 🎯 Flujo de Uso

### 1. Gestión de Himnos
1. Navega a la sección "Himnos"
2. Usa el botón "+" para ver himnos sin asignar
3. Selecciona un himno y asigna orden
4. Selecciona fecha usando el date picker mejorado
5. El himno se programa automáticamente

### 2. Gestión de Discursantes
1. Navega a la sección "Discursantes"
2. Usa el botón "+" para ver discursantes sin asignar
3. Selecciona un discursante y asigna tema
4. Selecciona orden y fecha
5. El discursante se programa automáticamente

### 3. Creación de Agendas
1. Navega a la sección "Agendas"
2. Usa el botón "+" para crear nueva agenda
3. Selecciona fecha y completa detalles
4. Agrega himnos y discursantes
5. Guarda la agenda

### 4. Edición de Agendas
1. En la lista de agendas, haz clic en una agenda
2. Modifica los detalles necesarios
3. Guarda los cambios o cancela

## 🔧 Scripts Disponibles

```bash
npm run dev          # Inicia servidor de desarrollo
npm run build        # Construye para producción
npm start            # Inicia servidor de producción
npm run lint         # Ejecuta ESLint
```

## 🎨 Personalización

### Modificar himnos iniciales
Edita `supabase/catalog-seed.sql` si quieres cambiar el catálogo compartido inicial

### Modificar discursantes iniciales
Los cambios de hablantes y discursos se realizan desde la aplicación o mediante migraciones y datos locales específicos

### Personalizar estilos
Modifica `app/globals.css` para cambios globales o componentes individuales

## 🐛 Troubleshooting

### Error de conexión con Supabase
- Verifica que `.env.local` tenga las credenciales correctas
- Confirma que el proyecto de Supabase esté activo
- Revisa los logs de Supabase para errores de conexión

### Date picker no funciona correctamente
- Asegúrate de haber instalado `react-datepicker`
- Verifica que los estilos CSS estén importados correctamente

### Errores de TypeScript en build
- Algunos componentes UI pueden requerir dependencias adicionales
- Revisa `package.json` para dependencias faltantes

## 🚧 Próximas Mejoras

- [ ] Sistema de autenticación de usuarios
- [ ] Exportación de agendas a PDF
- [ ] Notificaciones de recordatorios
- [ ] Modo offline con sincronización
- [ ] Estadísticas de uso de himnos y discursantes
- [ ] Plantillas de agendas predefinidas
- [ ] Sistema de búsqueda avanzada
- [ ] Multi-idioma (inglés, portugués)

## 📄 Licencia

Este proyecto es de uso interno para la gestión de reuniones religiosas.

## 👥 Contribución

Para contribuir a este proyecto:

1. Fork el repositorio
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -am 'Agrega nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request

## 📞 Soporte

Para reportar problemas o sugerencias, contacta al equipo de desarrollo.