'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Check, X, Clock, FileText } from 'lucide-react'
import { RankBadge } from '@/components/ui/RankBadge'

type ExcusedRecord = {
  id: string
  cadet_id: string
  semester: string
  formation_number: number
  status: string
  excuse_status: 'Pending' | 'Approved' | 'Rejected'
  excuse_reason?: string | null
  excuse_file_path?: string | null
  cadets: {
    id: string
    first_name: string
    last_name: string
    rank: string
    company: string | null
    platoon: string | null
  }
}

function toTitleCase(str: string) {
  return str.replace(
    /\w\S*/g,
    function(txt) {
      return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    }
  )
}

export default function LettersClient({ initialRecords }: { initialRecords: ExcusedRecord[] }) {
  const [records, setRecords] = useState<ExcusedRecord[]>(initialRecords)
  const [loading, setLoading] = useState<string | null>(null)
  const supabase = createClient()
  const router = useRouter()

  const handleAction = async (recordId: string, action: 'Approve' | 'Reject') => {
    setLoading(recordId)

    const newExcuseStatus = action === 'Approve' ? 'Approved' : 'Rejected'
    const newAttendanceStatus = action === 'Reject' ? 'Absent' : 'Excused'

    const { error } = await supabase
      .from('attendance')
      .update({
        excuse_status: newExcuseStatus,
        status: newAttendanceStatus
      })
      .eq('id', recordId)

    setLoading(null)

    if (error) {
      alert('Error updating excuse status: ' + error.message)
    } else {
      // If rejected, the status changes to Absent, so it should disappear from this list!
      // But maybe we keep it here to show it was rejected?
      // Since our query fetches 'status' = 'Excused', a rejected record will drop out on refresh.
      // Let's remove it locally.
      if (action === 'Reject') {
        setRecords(prev => prev.filter(r => r.id !== recordId))
      } else {
        setRecords(prev => prev.map(r => r.id === recordId ? { ...r, excuse_status: 'Approved' } : r))
      }
      router.refresh()
    }
  }

  if (records.length === 0) {
    return (
      <div className="bg-card border border-border rounded-none p-16 text-center shadow-xl relative rounded-xl shadow-md max-w-2xl mx-auto">
        
        <FileText className="h-14 w-14 text-muted-foreground/40 mx-auto mb-4" />
        <h3 className="text-lg font-playfair font-bold text-white uppercase tracking-wider mb-2">No Excused Cadets</h3>
        <p className="text-muted-foreground font-buenard text-xs">There are currently no pending or approved excuse records to review in the database.</p>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-none overflow-hidden shadow-2xl shadow-black/45 relative rounded-xl shadow-md">
      
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-foreground border-collapse font-buenard">
          <thead className="bg-[#031327] text-[10px] uppercase text-muted-foreground border-b border-border font-playfair tracking-[0.2em]">
            <tr>
              <th className="px-6 py-4.5 font-semibold">Cadet</th>
              <th className="px-6 py-4.5 font-semibold">Formation</th>
              <th className="px-6 py-4.5 font-semibold">Reason &amp; Document</th>
              <th className="px-6 py-4.5 font-semibold">Excuse Status</th>
              <th className="px-6 py-4.5 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {records.map(record => (
              <tr key={record.id} className="hover:bg-secondary/15 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap align-middle">
                  <div className="flex items-center gap-3">
                    <RankBadge rank={record.cadets.rank} />
                    <span className="font-semibold text-white flex items-center">
                      {toTitleCase(record.cadets.last_name)}, {toTitleCase(record.cadets.first_name)}
                      <span className="text-muted-foreground font-mono text-[9px] uppercase tracking-widest ml-2 bg-[#021124] px-1.5 py-0.5 border border-border/50">
                        {record.cadets.company} // PLT {record.cadets.platoon}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 align-middle font-mono text-xs text-muted-foreground">
                  {record.semester} // FORMATION {record.formation_number}
                </td>
                <td className="px-6 py-4 max-w-xs align-middle">
                  <div className="space-y-1.5">
                    <p className="text-xs text-slate-300 italic line-clamp-2" title={record.excuse_reason || 'No explanation provided.'}>
                      "{record.excuse_reason || 'No explanation provided.'}"
                    </p>
                    {record.excuse_file_path ? (
                      <button
                        onClick={() => {
                          const { data } = supabase.storage.from('excuse-letters').getPublicUrl(record.excuse_file_path!)
                          window.open(data.publicUrl, '_blank')
                        }}
                        className="inline-flex items-center gap-1 text-[9px] font-mono text-primary hover:text-primary-foreground hover:bg-primary/20 border border-primary/30 px-1.5 py-0.5 rounded-none transition-all mt-1 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" /> View Document
                      </button>
                    ) : (
                      <span className="text-[9px] text-muted-foreground/60 font-mono italic">// No attachment</span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 align-middle">
                  {record.excuse_status === 'Pending' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none text-[10px] font-mono bg-amber-500/10 text-amber-500 border border-amber-500/20 uppercase tracking-wider font-semibold">
                      <Clock className="w-3.5 h-3.5 animate-pulse" /> Pending Review
                    </span>
                  )}
                  {record.excuse_status === 'Approved' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none text-[10px] font-mono bg-primary/10 text-primary border border-primary/20 uppercase tracking-wider font-semibold">
                      <Check className="w-3.5 h-3.5" /> Approved
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-right align-middle">
                  {record.excuse_status === 'Pending' && (
                    <div className="flex justify-end gap-2.5">
                      <button
                        onClick={() => handleAction(record.id, 'Approve')}
                        disabled={loading === record.id}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground border border-primary px-3 py-1.5 rounded-none text-xs font-playfair font-bold tracking-widest uppercase transition-colors disabled:opacity-50 flex items-center gap-1 cursor-pointer shadow-[0_2px_8px_rgba(252,209,22,0.1)]"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleAction(record.id, 'Reject')}
                        disabled={loading === record.id}
                        className="bg-destructive hover:bg-destructive/90 text-destructive-foreground border border-destructive px-3 py-1.5 rounded-none text-xs font-playfair font-bold tracking-widest uppercase transition-colors disabled:opacity-50 flex items-center gap-1 cursor-pointer shadow-[0_2px_8px_rgba(206,17,38,0.1)]"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                  {record.excuse_status === 'Approved' && (
                    <span className="text-[10px] text-muted-foreground/60 font-mono italic">// SECURE_ARCHIVE</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
