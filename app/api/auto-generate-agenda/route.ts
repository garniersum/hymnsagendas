import { NextResponse } from 'next/server'
import { autoAgendaService } from '../../../services/autoAgendaService'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    // Verificar autenticación (opcional pero recomendado)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const result = await autoAgendaService.generateWeeklyAgenda()
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}