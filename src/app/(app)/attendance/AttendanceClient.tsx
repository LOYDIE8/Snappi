'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Save, Download } from 'lucide-react'
import { RankBadge } from '@/components/ui/RankBadge'

type Cadet = {
  id: string
  first_name: string
  last_name: string
  rank: string
  company: string | null
  platoon: string | null
}

function toTitleCase(str: string) {
  return str.replace(
    /\w\S*/g,
    function(txt) {
      return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    }
  )
}

type AttendanceStatus = 'Present' | 'Absent' | 'Excused'

type AttendanceRecord = {
  cadet_id: string
  status: AttendanceStatus
}

const COMPANIES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf']
const PLATOONS = ['1st Platoon', '2nd Platoon']
const FORMATIONS = Array.from({ length: 15 }, (_, i) => i + 1)

export default function AttendanceClient({ cadets, officerId }: { cadets: Cadet[], officerId: string }) {
  const [semester, setSemester] = useState('MS1')
  const [company, setCompany] = useState(COMPANIES[0])
  const [platoon, setPlatoon] = useState(PLATOONS[0])
  const [formation, setFormation] = useState(1)
  
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>({})
  const [demeritsState, setDemeritsState] = useState<Record<string, string[]>>({})
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (!target.closest('.dropdown-container')) {
        setOpenDropdown(null)
      }
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  // Derived state
  const currentCadets = cadets.filter(c => c.company === company && c.platoon === platoon)

  const DEMERIT_OPTIONS = ['No Haircut', 'Wrong T-Shirt', 'No Proper Buckle', 'Not Rubber Shoes']

  // Fetch existing attendance when filters change
  useEffect(() => {
    async function loadAttendance() {
      setLoading(true)
      const { data, error } = await supabase
        .from('attendance')
        .select('cadet_id, status, demerits')
        .eq('semester', semester)
        .eq('platoon', `${company} ${platoon}`)
        .eq('formation_number', formation)

      if (data) {
        const newAttendance: Record<string, AttendanceStatus> = {}
        const newDemerits: Record<string, string[]> = {}
        data.forEach(record => {
          newAttendance[record.cadet_id] = record.status as AttendanceStatus
          newDemerits[record.cadet_id] = record.demerits || []
        })
        setAttendance(newAttendance)
        setDemeritsState(newDemerits)
      }
      setLoading(false)
    }
    loadAttendance()
  }, [semester, company, platoon, formation, supabase])

  const handleStatusChange = (cadetId: string, status: AttendanceStatus) => {
    setAttendance(prev => ({ ...prev, [cadetId]: status }))
    if (status !== 'Present') {
      setDemeritsState(prev => ({ ...prev, [cadetId]: [] }))
    }
  }

  const toggleDemerit = (cadetId: string, demerit: string) => {
    setDemeritsState(prev => {
      const current = prev[cadetId] || []
      const updated = current.includes(demerit)
        ? current.filter(d => d !== demerit)
        : [...current, demerit]
      return { ...prev, [cadetId]: updated }
    })
  }

  const handleSave = async () => {
    setLoading(true)
    
    // Prepare upsert data
    const records = currentCadets.map(cadet => {
      const status = attendance[cadet.id] || 'Absent'
      return {
        cadet_id: cadet.id,
        semester,
        platoon: `${company} ${platoon}`,
        formation_number: formation,
        status,
        excuse_status: status === 'Excused' ? 'Pending' : null,
        demerits: demeritsState[cadet.id] || [],
        recorded_by: officerId ? officerId : null
      }
    })

    if (records.length === 0) {
      alert('No cadets in this platoon to save.')
      setLoading(false)
      return
    }

    const { error } = await supabase
      .from('attendance')
      .upsert(records, { onConflict: 'cadet_id,semester,formation_number' })

    if (error) {
      alert('Failed to save attendance: ' + error.message)
    } else {
      alert('Attendance saved successfully.')
    }
    setLoading(false)
  }

  const handleExportCSV = () => {
    const headers = ['Rank', 'Last Name', 'First Name', 'Status', 'Demerits']
    const rows = currentCadets.map(cadet => {
      const status = attendance[cadet.id] || 'Absent'
      const demerits = demeritsState[cadet.id]?.join(' | ') || 'None'
      return [
        cadet.rank,
        toTitleCase(cadet.last_name),
        toTitleCase(cadet.first_name),
        status,
        demerits
      ].map(field => `"${field}"`).join(',')
    })
    
    const csvContent = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `Attendance_${company}_${platoon}_F${formation}_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  return (
    <div className="space-y-6 relative z-10">
      
      {/* Controls Card */}
      <div className="bg-card border border-border rounded-none p-6 grid grid-cols-1 md:grid-cols-4 gap-5 shadow-[0_4px_20px_rgba(0,0,0,0.3)] relative rounded-xl shadow-md">
        
        
        <div>
          <label className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Semester</label>
          <select 
            value={semester} onChange={e => setSemester(e.target.value)}
            className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard cursor-pointer"
          >
            <option value="MS1">MS1</option>
            <option value="MS2">MS2</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Company</label>
          <select 
            value={company} onChange={e => setCompany(e.target.value)}
            className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard cursor-pointer"
          >
            {COMPANIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Platoon</label>
          <select 
            value={platoon} onChange={e => setPlatoon(e.target.value)}
            className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard cursor-pointer"
          >
            {PLATOONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Formation</label>
          <select 
            value={formation} onChange={e => setFormation(Number(e.target.value))}
            className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard cursor-pointer"
          >
            {FORMATIONS.map(f => <option key={f} value={f}>Formation {f}</option>)}
          </select>
        </div>
      </div>

      {/* Attendance Matrix Card */}
      <div className="bg-card border border-border rounded-none shadow-2xl shadow-black/45 relative rounded-xl shadow-md">
        
        
        <div className="p-5 bg-[#031327] border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-base font-playfair font-bold text-white tracking-widest uppercase flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-primary animate-pulse" />
            {company} Co - {platoon} (F{formation})
          </h2>
          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCSV}
              disabled={currentCadets.length === 0}
              className="flex items-center gap-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/40 px-4 py-2 rounded-none transition-colors disabled:opacity-50 font-playfair tracking-widest uppercase text-xs font-bold cursor-pointer h-[38px]"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              onClick={handleSave}
              disabled={loading || currentCadets.length === 0}
              className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground border border-primary px-4 py-2 rounded-none transition-colors disabled:opacity-50 font-playfair tracking-widest uppercase text-xs font-bold cursor-pointer h-[38px] shadow-[0_4px_12px_rgba(252,209,22,0.15)]"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Saving...' : 'Save Records'}
            </button>
          </div>
        </div>
        
        {currentCadets.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground font-mono text-xs">
            // NO CADETS ARE CURRENTLY ASSIGNED TO THIS PLATOON
          </div>
        ) : (
          <div className="w-full">
            <table className="w-full text-left text-sm text-foreground border-collapse font-buenard">
              <thead className="bg-[#021124] text-[10px] uppercase text-muted-foreground border-b border-border font-playfair tracking-[0.2em]">
                <tr>
                  <th className="px-6 py-4 font-semibold">Cadet Name</th>
                  <th className="px-6 py-4 font-semibold text-center w-28">Present</th>
                  <th className="px-6 py-4 font-semibold text-center w-28">Absent</th>
                  <th className="px-6 py-4 font-semibold text-center w-28">Excused</th>
                  <th className="px-6 py-4 font-semibold w-[200px]">Demerits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {currentCadets.map(cadet => {
                  const status = attendance[cadet.id]
                  return (
                    <tr key={cadet.id} className="hover:bg-secondary/15 transition-colors">
                      <td className="px-6 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <RankBadge rank={cadet.rank} />
                          <span className="font-semibold text-white whitespace-nowrap">
                            {toTitleCase(cadet.last_name)}, {toTitleCase(cadet.first_name)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center align-middle">
                        <label className="inline-flex items-center justify-center p-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name={`status-${cadet.id}`} 
                            checked={status === 'Present'}
                            onChange={() => handleStatusChange(cadet.id, 'Present')}
                            className="h-4 w-4 text-primary bg-[#031327] border-border focus:ring-primary focus:ring-offset-[#021124]"
                          />
                        </label>
                      </td>
                      <td className="px-6 py-4 text-center align-middle">
                        <label className="inline-flex items-center justify-center p-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name={`status-${cadet.id}`} 
                            checked={status === 'Absent'}
                            onChange={() => handleStatusChange(cadet.id, 'Absent')}
                            className="h-4 w-4 text-destructive bg-[#031327] border-border focus:ring-destructive focus:ring-offset-[#021124]"
                          />
                        </label>
                      </td>
                      <td className="px-6 py-4 text-center align-middle">
                        <label className="inline-flex items-center justify-center p-2 cursor-pointer">
                          <input 
                            type="radio" 
                            name={`status-${cadet.id}`} 
                            checked={status === 'Excused'}
                            onChange={() => handleStatusChange(cadet.id, 'Excused')}
                            className="h-4 w-4 text-yellow-500 bg-[#031327] border-border focus:ring-yellow-500 focus:ring-offset-[#021124]"
                          />
                        </label>
                      </td>
                      <td className="px-6 py-4 align-middle">
                        <div className="relative dropdown-container">
                          <button 
                            disabled={status !== 'Present'}
                            onClick={(e) => {
                              e.stopPropagation()
                              setOpenDropdown(openDropdown === cadet.id ? null : cadet.id)
                            }}
                            className={`px-3 py-2 rounded-none text-xs text-left w-44 flex justify-between items-center transition-all border font-mono ${
                              status === 'Present' 
                                ? 'bg-[#031327] text-slate-300 border-border hover:border-primary cursor-pointer' 
                                : 'bg-background/50 text-muted-foreground border-border/40 cursor-not-allowed opacity-50'
                            }`}
                          >
                            {demeritsState[cadet.id]?.length > 0 
                              ? `${demeritsState[cadet.id].length} INFRACTION(S)` 
                              : 'NONE'}
                            <span className="text-slate-500 opacity-50 ml-2 text-[8px]">▼</span>
                          </button>
                          
                          {status === 'Present' && openDropdown === cadet.id && (
                            <div 
                              className="absolute top-full right-0 md:left-0 mt-1 w-52 bg-[#031327] border border-border rounded-none shadow-2xl p-2 z-[999]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {DEMERIT_OPTIONS.map(demerit => {
                                const isChecked = demeritsState[cadet.id]?.includes(demerit) || false
                                return (
                                  <label key={demerit} className="flex items-center gap-2.5 px-2.5 py-2 hover:bg-[#12345e]/40 rounded-none cursor-pointer text-xs text-slate-300 transition-colors">
                                    <input 
                                      type="checkbox" 
                                      checked={isChecked}
                                      onChange={() => toggleDemerit(cadet.id, demerit)}
                                      className="rounded-none border-border bg-background text-destructive focus:ring-destructive focus:ring-offset-background"
                                    />
                                    <span className="truncate">{demerit}</span>
                                    <span className="text-destructive ml-auto font-mono text-[10px] font-bold">-5</span>
                                  </label>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
