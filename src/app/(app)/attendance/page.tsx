import { createClient } from '@/lib/supabase/server'
import AttendanceClient from './AttendanceClient'
import { ClipboardCheck } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function AttendancePage() {
  const supabase = await createClient()

  // Fetch all assigned cadets
  const { data: cadets, error } = await supabase
    .from('cadets')
    .select('id, first_name, last_name, rank, company, platoon')
    .not('company', 'is', null)
    .not('platoon', 'is', null)
    .order('last_name', { ascending: true })

  if (error) {
    return (
      <div className="text-destructive p-4 bg-destructive/10 rounded-md border border-destructive/20">
        Error loading cadets for attendance: {error.message}
      </div>
    )
  }

  // Get current user to pass as recorded_by
  const { data: { user } } = await supabase.auth.getUser()

  let currentOfficerId = ''
  if (user) {
    const { data: officer } = await supabase
      .from('officers')
      .select('id')
      .eq('auth_user_id', user.id)
      .single()
    if (officer) currentOfficerId = officer.id
  }

  return (
    <div className="w-full relative z-10 space-y-6">
      {/* Tactical Banner Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-playfair text-xs tracking-[0.2em] mb-2 uppercase font-bold">
            <span className="w-1.5 h-1.5 bg-primary animate-pulse inline-block" />
            Muster Console // Log Operations
          </div>
          <h1 className="text-4xl font-playfair font-black tracking-wider uppercase text-foreground drop-shadow-md flex items-center gap-3">
            <ClipboardCheck className="h-8 w-8 text-primary" />
            Attendance Tracking
          </h1>
          <p className="font-buenard text-muted-foreground text-xs md:text-sm mt-1">
            Record formation attendance per platoon (15 formations per semester).
          </p>
        </div>
      </div>

      <AttendanceClient 
        cadets={cadets || []} 
        officerId={currentOfficerId} 
      />
    </div>
  )
}
