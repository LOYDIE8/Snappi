'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { RankBadge } from '@/components/ui/RankBadge'

type Cadet = {
  id: string
  first_name: string
  last_name: string
  rank: string
}

type Demerit = {
  id: string
  reason: string
  date: string
  created_at: string
  cadets: { id: string; first_name: string; last_name: string; rank: string } | null
  officers: { id: string; rank: string; last_name: string } | null
}

export default function DemeritsClient({ cadets, initialDemerits, officerId }: { cadets: Cadet[], initialDemerits: Demerit[], officerId: string }) {
  const [demerits] = useState<Demerit[]>(initialDemerits)

  return (
    <div className="space-y-5 relative z-10">
      
      {/* Actions Bar */}
      <div className="flex justify-between items-center">
        <a
          href="/attendance"
          className="inline-flex items-center gap-2 bg-destructive/10 hover:bg-destructive/20 text-destructive border border-destructive/40 px-4 py-2.5 rounded-none transition-all font-playfair tracking-widest uppercase text-xs font-bold cursor-pointer shadow-[0_2px_10px_rgba(206,17,38,0.05)] h-[38px]"
        >
          <Plus className="h-4 w-4" />
          Record Demerits via Attendance Sheet
        </a>
      </div>

      {/* Demerits Log Table Card */}
      <div className="bg-card border border-border rounded-none overflow-hidden shadow-2xl shadow-black/45 relative rounded-xl shadow-md">
        
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-foreground border-collapse font-buenard">
            <thead className="bg-[#031327] text-[10px] uppercase text-muted-foreground border-b border-border font-playfair tracking-[0.2em]">
              <tr>
                <th className="px-6 py-4.5 font-semibold">Date Logged</th>
                <th className="px-6 py-4.5 font-semibold">Cadet</th>
                <th className="px-6 py-4.5 font-semibold">Infraction Description</th>
                <th className="px-6 py-4.5 font-semibold text-right">Authorized By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {demerits.map((demerit) => (
                <tr key={demerit.id} className="hover:bg-secondary/15 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-muted-foreground align-middle">
                    {format(new Date(demerit.date), 'MMM d, yyyy').toUpperCase()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap align-middle">
                    {demerit.cadets ? (
                      <div className="flex items-center gap-3">
                        <RankBadge rank={demerit.cadets.rank} />
                        <span className="font-semibold text-white">
                          {demerit.cadets.last_name}, {demerit.cadets.first_name}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground font-mono italic">// Unknown</span>
                    )}
                  </td>
                  <td className="px-6 py-4 align-middle text-slate-300">
                    <span className="inline-block border-l-2 border-accent pl-2 italic">
                      "{demerit.reason}"
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right align-middle font-mono text-xs text-muted-foreground">
                    {demerit.officers ? (
                      <span className="bg-[#021124] px-2.5 py-1 border border-border/50 text-slate-300">
                        {demerit.officers.rank.toUpperCase()} {demerit.officers.last_name.toUpperCase()}
                      </span>
                    ) : (
                      <span className="italic text-muted-foreground/60">// Unknown</span>
                    )}
                  </td>
                </tr>
              ))}
              {demerits.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground font-mono text-xs">
                    // NO DEMERIT INFRACTIONS REGISTERED IN THE SYSTEMS DATABASE
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
