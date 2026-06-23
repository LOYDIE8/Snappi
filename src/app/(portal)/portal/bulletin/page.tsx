'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BulletinFeed } from '@/components/bulletin/BulletinFeed'

export default function CadetBulletinPage() {
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [nextFormation, setNextFormation] = useState<any>(null)

  const supabase = createClient()

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        
        if (data) {
          setCurrentUser(data)
        }
      }

      const { data: formationData } = await supabase.from('next_formation').select('*').eq('id', 1).single()
      if (formationData) setNextFormation(formationData)

      setLoading(false)
    }
    fetchUser()
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="relative w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div className="border-b border-border pb-4">
        <h1 className="text-3xl font-playfair font-bold tracking-wider uppercase text-foreground drop-shadow-md">
          Bulletin Board
        </h1>
        <p className="font-buenard text-muted-foreground text-sm mt-1">
          Stay updated with the latest announcements from your officers.
        </p>
      </div>

      {/* Next Formation Banner */}
      {nextFormation && (
        <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-xl border border-white/10 p-6 mb-8 relative overflow-hidden flex items-center justify-between">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>
          <div>
            <div className="flex items-center gap-2 text-primary/80 font-bold tracking-widest mb-1 uppercase text-[10px] sm:text-xs">
              Upcoming Muster
            </div>
            <h2 className="text-xl sm:text-2xl font-playfair font-bold text-white tracking-wider">
              Formation {nextFormation.formation_number} of 15
            </h2>
            <p className="text-white/60 font-mono text-xs tracking-widest uppercase mt-1">
              Semester: {nextFormation.semester}
            </p>
          </div>
          <div className="text-right">
            <span className="text-lg sm:text-xl font-light tracking-wide text-white/90 block">
              {new Date(nextFormation.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
          </div>
        </div>
      )}

      {/* Feed Section - View Only for Cadets (No Create Post Form) */}
      <BulletinFeed currentUser={currentUser} />
    </div>
  )
}
