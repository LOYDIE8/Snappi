import { createClient } from '@/lib/supabase/server'
import RosterClient from './RosterClient'
import { Users } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function RosterPage() {
  const supabase = await createClient()

  // Fetch all cadets
  const { data: cadets, error } = await supabase
    .from('cadets')
    .select('*')
    .order('last_name', { ascending: true })

  if (error) {
    return (
      <div className="text-destructive p-4 bg-destructive/10 rounded-md border border-destructive/20">
        Error loading roster: {error.message}
      </div>
    )
  }

  return (
    <div className="w-full relative z-10 space-y-6">
      {/* Tactical Banner Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-playfair text-xs tracking-[0.2em] mb-2 uppercase font-bold">
            <span className="w-1.5 h-1.5 bg-primary animate-pulse inline-block" />
            Personnel Database // Active Registry
          </div>
          <h1 className="text-4xl font-playfair font-black tracking-wider uppercase text-foreground drop-shadow-md flex items-center gap-3">
            <Users className="h-8 w-8 text-primary" />
            Cadet Roster
          </h1>
          <p className="font-buenard text-muted-foreground text-xs md:text-sm mt-1">
            Complete registry of Navy ROTC cadets with tactical assignments and discipline records.
          </p>
        </div>
      </div>

      <RosterClient initialCadets={cadets || []} />
    </div>
  )
}
