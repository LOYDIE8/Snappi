import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import LettersClient from './LettersClient'
import { FileText } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function LettersPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // We fetch attendance records that are marked as Excused, but also fetch the cadet details
  const { data: excusedRecords, error } = await supabase
    .from('attendance')
    .select(`
      id,
      cadet_id,
      semester,
      formation_number,
      status,
      excuse_status,
      excuse_reason,
      excuse_file_path,
      cadets (
        id,
        first_name,
        last_name,
        rank,
        company,
        platoon
      )
    `)
    .eq('status', 'Excused')
    .order('formation_number', { ascending: false })

  if (error) {
    console.error('Error fetching excused records:', error)
  }

  const formattedRecords = excusedRecords?.map(record => ({
    ...record,
    cadets: Array.isArray(record.cadets) ? record.cadets[0] || null : record.cadets
  })) || []

  return (
    <div className="w-full relative z-10 space-y-6">
      {/* Tactical Banner Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-playfair text-xs tracking-[0.2em] mb-2 uppercase font-bold">
            <span className="w-1.5 h-1.5 bg-primary animate-pulse inline-block" />
            Operations Command // Excuse Letters
          </div>
          <h1 className="text-4xl font-playfair font-black tracking-wider uppercase text-foreground drop-shadow-md flex items-center gap-3">
            <FileText className="h-8 w-8 text-primary" />
            Excuse Letters
          </h1>
          <p className="font-buenard text-muted-foreground text-xs md:text-sm mt-1">
            Manage cadets marked as Excused. Approve their excuse letters or reject them to convert their status to Absent.
          </p>
        </div>
      </div>

      <LettersClient initialRecords={formattedRecords as any} />
    </div>
  )
}
