import { supabase } from '../lib/supabase'
import { agendaService } from './agendaService'
import { hymnService } from './hymnService'
import { speakerService } from './speakerService'
import { collectionService } from './collectionService'
import { appSettingsService } from './appSettingsService'
import { HymnOrder, SpeakerOrder } from '../types'

const checkSupabaseConfig = () => {
  if (!supabase) {
    throw new Error('Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env.local file.')
  }
}

// Verificar si una fecha está en temporada navideña (15 nov - 31 dic)
const isChristmasSeason = (date: Date): boolean => {
  const month = date.getMonth() // 0-11 (enero-diciembre)
  const day = date.getDate()
  
  // Noviembre 15 en adelante o todo diciembre
  if (month === 10 && day >= 15) return true // Noviembre
  if (month === 11) return true // Diciembre
  
  return false
}

// Obtener el próximo domingo desde la última agenda creada
const getNextSundayFromLastAgenda = async (): Promise<string> => {
  // Obtener todas las agendas ordenadas por fecha descendente
  const allAgendas = await agendaService.getAgendas()
  
  if (allAgendas.length === 0) {
    // Si no hay agendas, usar el próximo domingo desde hoy
    const today = new Date()
    const dayOfWeek = today.getDay()
    const daysUntilSunday = (7 - dayOfWeek) % 7 || 7
    const nextSunday = new Date(today)
    nextSunday.setDate(today.getDate() + daysUntilSunday)
    return nextSunday.toISOString().split('T')[0]
  }
  
  // Encontrar la agenda más reciente
  const lastAgenda = allAgendas[allAgendas.length - 1]
  const lastDate = new Date(lastAgenda.date + 'T00:00:00')
  
  // Calcular el siguiente domingo desde esa fecha
  const dayOfWeek = lastDate.getDay()
  const daysUntilSunday = (7 - dayOfWeek) % 7 || 7
  const nextSunday = new Date(lastDate)
  nextSunday.setDate(lastDate.getDate() + daysUntilSunday)
  
  return nextSunday.toISOString().split('T')[0]
}

// Seleccionar himno aleatorio de una lista
const selectRandomHymn = (hymns: any[]) => {
  if (hymns.length === 0) return null
  const randomIndex = Math.floor(Math.random() * hymns.length)
  return hymns[randomIndex]
}

// Seleccionar discursantes aleatorios
const selectRandomSpeakers = (speakers: any[], count: number) => {
  const shuffled = [...speakers].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}

export const autoAgendaService = {
  generateWeeklyAgenda: async (): Promise<{ success: boolean; message: string; agendaDate?: string }> => {
    try {
      checkSupabaseConfig()
      
      const nextSunday = await getNextSundayFromLastAgenda()
      const nextSundayDate = new Date(nextSunday + 'T00:00:00')
      
      // Verificar si ya existe agenda para ese domingo
      const existingAgenda = await agendaService.getAgendaByDate(nextSunday)
      if (existingAgenda) {
        return { success: false, message: `Ya existe una agenda para el ${nextSunday}` }
      }
      
      // Obtener himnos disponibles
      const availableHymns = await hymnService.getAvailableHymns()
      
      // Obtener discursantes disponibles
      const availableSpeakers = await speakerService.getAvailableSpeakers()
      
      // Obtener todas las colecciones para encontrar el ID de "himnos"
      const collections = await collectionService.getCollections()
      const himnosCollection = collections.find(c => c.collection.toLowerCase() === 'himnos')
      const himnosCollectionId = himnosCollection?.id
      
      // Verificar si es temporada navideña
      const isChristmas = isChristmasSeason(nextSundayDate)
      
      // Filtrar himnos por criterios
      const sacramentalHymns = availableHymns.filter(h =>
        h.topic?.toLowerCase() === 'santa cena'
      )

      // Excluir himnos navideños cuando no es temporada
      const nonChristmasHymns = availableHymns.filter(h =>
        !h.topic?.toLowerCase().includes('navideño') &&
        !h.topic?.toLowerCase().includes('navidad') &&
        !h.topic?.toLowerCase().includes('christmas')
      )
      
      const hogarHymns = nonChristmasHymns.filter(h =>
        h.collection?.toLowerCase().includes('hogar')
      )

      // Himnos navideños (por tema)
      const christmasHymns = availableHymns.filter(h =>
        h.topic?.toLowerCase().includes('navideño') ||
        h.topic?.toLowerCase().includes('navidad') ||
        h.topic?.toLowerCase().includes('christmas')
      )


      // Seleccionar primer himno y himno final según la temporada
      let firstHymn: any
      let lastHymn: any

      if (isChristmas && christmasHymns.length > 0) {
        // Temporada navideña: usar himnos navideños de cualquier colección
        const shuffledChristmas = [...christmasHymns].sort(() => Math.random() - 0.5)
        firstHymn = shuffledChristmas[0]
        lastHymn = shuffledChristmas.length > 1 ? shuffledChristmas[1] : selectRandomHymn(nonChristmasHymns.filter(h => h.id !== firstHymn?.id))
      } else {
        // No es temporada navideña: usar solo de la colección "himnos" (excluyendo navideños)
        if (himnosCollectionId) {
          const himnosCollectionHymns = nonChristmasHymns.filter(h => h.collection_id === himnosCollectionId)
          const shuffledHimnos = [...himnosCollectionHymns].sort(() => Math.random() - 0.5)
          firstHymn = shuffledHimnos[0]
          lastHymn = shuffledHimnos.length > 1 ? shuffledHimnos[1] : selectRandomHymn(nonChristmasHymns.filter(h => h.id !== firstHymn?.id))
        } else {
          // Fallback si no se encuentra la colección "himnos" (excluyendo navideños)
          const otherHymns = nonChristmasHymns.filter(h =>
            !h.topic?.toLowerCase().includes('santa cena') &&
            !h.collection?.toLowerCase().includes('hogar')
          )
          firstHymn = selectRandomHymn(otherHymns)
          lastHymn = selectRandomHymn(otherHymns.filter(h => h.id !== firstHymn?.id))
        }
      }
      
      const sacramentalHymn = selectRandomHymn(sacramentalHymns)
      
      let hogarHymn: any
      if (isChristmas && christmasHymns.length > 0) {      
        hogarHymn = selectRandomHymn(christmasHymns)
      } else {
        hogarHymn = selectRandomHymn(hogarHymns)
      }
      
      // Seleccionar 3 discursantes aleatorios
      const selectedSpeakers = selectRandomSpeakers(availableSpeakers, 3)

      // Obtener configuración de la aplicación para el unit_type
      const settings = await appSettingsService.getSettings()

      // Crear la agenda
      const agenda = await agendaService.createAgenda({
        date: nextSunday,
        conducting_id: null,
        presiding_id: null,
        meeting_type: null,
        unit_type: settings?.default_unit_type || 'barrio',
        asuntos_barrio: false,
        asuntos_estaca: false,
        domingo_testimonios: false
      })
      
      // Asignar himnos a la agenda
      const hymnAssignments = [
        { hymn: firstHymn, order: 'Primer himno' as HymnOrder },
        { hymn: sacramentalHymn, order: 'Sacramental' as HymnOrder },
        { hymn: hogarHymn, order: 'Intermedio o número especial' as HymnOrder },
        { hymn: lastHymn, order: 'Himno final' as HymnOrder }
      ]
      
      for (const assignment of hymnAssignments) {
        if (assignment.hymn) {
          await agendaService.addHymnToAgenda(agenda.id, assignment.hymn.id, assignment.order)
        }
      }
      
      // Asignar discursantes a la agenda
      for (let i = 0; i < selectedSpeakers.length; i++) {
        await agendaService.addSpeakerToAgenda(agenda.id, selectedSpeakers[i].id, (i + 1) as SpeakerOrder)
      }
      
      return { 
        success: true, 
        message: `Agenda generada exitosamente para el ${nextSunday}`,
        agendaDate: nextSunday
      }
      
    } catch (error) {
      console.error('Error generating weekly agenda:', error)
      return { 
        success: false, 
        message: `Error al generar agenda: ${error instanceof Error ? error.message : 'Unknown error'}` 
      }
    }
  }
}