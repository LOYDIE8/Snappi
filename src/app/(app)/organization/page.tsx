import { createClient } from '@/lib/supabase/server'
import { Building2, ChevronRight, Users } from 'lucide-react'
import NextLink from 'next/link'

export const dynamic = 'force-dynamic'

const COMPANIES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf']

export default async function OrganizationPage() {
  const supabase = await createClient()

  // Fetch all cadets to count them
  const { data: cadets, error } = await supabase
    .from('cadets')
    .select('company')

  if (error) {
    return (
      <div className="text-destructive p-4 bg-destructive/10 rounded-md border border-destructive/20">
        Error loading organization data: {error.message}
      </div>
    )
  }

  const counts: Record<string, number> = {}
  let unassignedCount = 0

  cadets?.forEach(cadet => {
    if (!cadet.company) {
      unassignedCount++
    } else {
      counts[cadet.company] = (counts[cadet.company] || 0) + 1
    }
  })

  return (
    <div className="w-full relative z-10 space-y-8">
      {/* Tactical Banner Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-playfair text-xs tracking-[0.2em] mb-2 uppercase font-bold">
            <span className="w-1.5 h-1.5 bg-primary animate-pulse inline-block" />
            Command Hierarchy // Division Structure
          </div>
          <h1 className="text-4xl font-playfair font-black tracking-wider uppercase text-foreground drop-shadow-md flex items-center gap-3">
            <Building2 className="h-8 w-8 text-primary" />
            Organizations
          </h1>
          <p className="font-buenard text-muted-foreground text-xs md:text-sm mt-1">
            Select a company division to manage platoon assignments and personnel deployment.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {/* Unassigned Banner */}
        <NextLink href="/organization/Unassigned" className="group block relative bg-card border-y border-r border-border/60 hover:bg-muted transition-colors" style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 20px) 100%, 0 100%)' }}>
          {/* Neon Top Border on Hover */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-transparent group-hover:bg-primary/50 transition-colors z-30" />
          
          {/* Massive Watermark Letter */}
          <div className="absolute -left-6 top-1/2 -translate-y-1/2 text-[140px] font-black text-slate-800/15 group-hover:text-primary/5 transition-colors pointer-events-none font-playfair italic z-0 select-none">
            U
          </div>
          
          <div className="relative z-20 flex items-center justify-between p-6 border-l-4 border-slate-700 group-hover:border-primary transition-colors">
            <div className="flex items-center gap-6">
              <div className="bg-[#021124] text-slate-400 p-4 rounded-none group-hover:text-primary group-hover:bg-primary/10 transition-colors shadow-inner border border-border">
                <Users className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl font-playfair font-bold tracking-widest text-white uppercase group-hover:text-primary transition-colors">Unassigned Pool</h2>
                <div className="flex items-center gap-2 mt-1">
                  <div className="h-[2px] w-4 bg-slate-700 group-hover:bg-primary/50 transition-colors"></div>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">// Awaiting Orders</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-12 pr-8">
              <div className="text-right">
                <p className="text-4xl font-black text-slate-300 group-hover:text-white transition-colors">{unassignedCount}</p>
                <p className="text-xs text-slate-500 uppercase tracking-widest font-playfair">Personnel</p>
              </div>
              
              {/* Tactical Crosshair / Arrow */}
              <div className="w-12 h-12 flex items-center justify-center border border-slate-700 bg-slate-950 group-hover:border-primary group-hover:bg-primary/10 transition-all group-hover:translate-x-2 relative" style={{ clipPath: 'polygon(20% 0, 100% 0, 100% 80%, 80% 100%, 0 100%, 0 20%)' }}>
                <ChevronRight className="w-6 h-6 text-slate-400 group-hover:text-primary transition-colors" />
              </div>
            </div>
          </div>
        </NextLink>

        {/* Company Banners */}
        {COMPANIES.map(company => {
          const count = counts[company] || 0
          const initial = company.charAt(0)
          return (
            <NextLink key={company} href={`/organization/${company}`} className="group block relative bg-card border-y border-r border-border/60 hover:bg-muted transition-colors" style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 20px) 100%, 0 100%)' }}>
              <div className="absolute top-0 left-0 w-full h-[2px] bg-transparent group-hover:bg-primary/50 transition-colors z-30" />
              
              <div className="absolute -left-6 top-1/2 -translate-y-1/2 text-[140px] font-black text-slate-800/15 group-hover:text-primary/5 transition-colors pointer-events-none font-playfair italic z-0 select-none">
                {initial}
              </div>
              
              <div className="relative z-20 flex items-center justify-between p-6 border-l-4 border-slate-700 group-hover:border-primary transition-colors">
                <div className="flex items-center gap-6">
                  <div className="bg-[#021124] text-slate-400 p-4 rounded-none group-hover:text-primary group-hover:bg-primary/10 transition-colors shadow-inner border border-border">
                    <Building2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-playfair font-bold tracking-widest text-white uppercase group-hover:text-primary transition-colors">{company} Company</h2>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="h-[2px] w-4 bg-slate-700 group-hover:bg-primary/50 transition-colors"></div>
                      <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">// Active Tactical Unit</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-12 pr-8">
                  <div className="text-right">
                    <p className="text-4xl font-black text-slate-300 group-hover:text-white transition-colors">{count}</p>
                    <p className="text-xs text-slate-500 uppercase tracking-widest font-playfair">Personnel</p>
                  </div>
                  
                  <div className="w-12 h-12 flex items-center justify-center border border-slate-700 bg-slate-950 group-hover:border-primary group-hover:bg-primary/10 transition-all group-hover:translate-x-2 relative" style={{ clipPath: 'polygon(20% 0, 100% 0, 100% 80%, 80% 100%, 0 100%, 0 20%)' }}>
                    <ChevronRight className="w-6 h-6 text-slate-400 group-hover:text-primary transition-colors" />
                  </div>
                </div>
              </div>
            </NextLink>
          )
        })}
      </div>
    </div>
  )
}
