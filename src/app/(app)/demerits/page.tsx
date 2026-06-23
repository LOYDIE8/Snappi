import { createClient } from '@/lib/supabase/server'
import DemeritsClient from './DemeritsClient'
import { AlertTriangle } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function DemeritsPage() {
  const supabase = await createClient()

  // Fetch all cadets for the dropdown
  const { data: cadets, error: cadetsError } = await supabase
    .from('cadets')
    .select('id, first_name, last_name, rank')
    .order('last_name', { ascending: true })

  // Fetch all attendance records that contain demerits, joining cadet and officer details
  const { data: attendanceData, error: attendanceError } = await supabase
    .from('attendance')
    .select(`
      id,
      demerits,
      created_at,
      cadets (id, first_name, last_name, rank),
      officers:recorded_by (id, rank, last_name)
    `)

  if (cadetsError || attendanceError) {
    return (
      <div className="text-destructive p-4 bg-destructive/10 rounded-md border border-destructive/20">
        Error loading data: {cadetsError?.message || attendanceError?.message}
      </div>
    )
  }

  // Compile list of demerits from attendance records
  const demeritsList: any[] = []
  attendanceData?.forEach(record => {
    if (record.demerits && record.demerits.length > 0) {
      record.demerits.forEach((infraction: string) => {
        demeritsList.push({
          id: `${record.id}-${infraction}`,
          reason: infraction,
          date: record.created_at,
          cadets: Array.isArray(record.cadets) ? record.cadets[0] || null : record.cadets,
          officers: Array.isArray(record.officers) ? record.officers[0] || null : record.officers
        })
      })
    }
  })

  // Sort demerits list by date descending
  demeritsList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  // Get current user to pass as recorded_by
  const { data: { user } } = await supabase.auth.getUser()
  
  let currentOfficerId = ''
  if (user) {
    const { data: officer } = await supabase.from('officers').select('id').eq('auth_user_id', user.id).single()
    if (officer) currentOfficerId = officer.id
  }

  return (
    <div className="w-full relative z-10 space-y-6">
      {/* Tactical Banner Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-accent font-playfair text-xs tracking-[0.2em] mb-2 uppercase font-bold">
            <span className="w-1.5 h-1.5 bg-accent animate-pulse inline-block" />
            Discipline Command // Infractions Registry
          </div>
          <h1 className="text-4xl font-playfair font-black tracking-wider uppercase text-foreground drop-shadow-md flex items-center gap-3">
            <AlertTriangle className="h-8 w-8 text-accent" />
            Demerits Log
          </h1>
          <p className="font-buenard text-muted-foreground text-xs md:text-sm mt-1">
            Record and track disciplinary actions across the Navy ROTC corps.
          </p>
        </div>
      </div>

      <DemeritsClient 
        cadets={cadets || []} 
        initialDemerits={demeritsList}
        officerId={currentOfficerId}
      />
    </div>
  )
}
