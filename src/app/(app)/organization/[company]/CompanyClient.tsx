'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ChevronRight, Settings2, UserPlus, CheckCircle2, ShieldAlert, Download } from 'lucide-react'
import { RankBadge } from '@/components/ui/RankBadge'

type Cadet = {
  id: string
  first_name: string
  last_name: string
  rank: string
  company: string | null
  platoon: string | null
  course: string
  section: string
  dob: string
  barangay: string
  email: string | null
  gender: string
}

const PLATOONS = ['1st Platoon', '2nd Platoon']
const ALL_COMPANIES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf']

function toTitleCase(str: string) {
  return str.replace(
    /\w\S*/g,
    function(txt) {
      return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    }
  )
}

export default function CompanyClient({ 
  initialCadets, 
  canAssign, 
  companyName,
  isUnassigned
}: { 
  initialCadets: Cadet[], 
  canAssign: boolean,
  companyName: string,
  isUnassigned: boolean
}) {
  const [cadets, setCadets] = useState<Cadet[]>(initialCadets)
  const [isEditMode, setIsEditMode] = useState(false)
  
  // Assignment state
  const [selectedCadets, setSelectedCadets] = useState<Set<string>>(new Set())
  const [targetCompany, setTargetCompany] = useState<string>('')
  const [targetPlatoon, setTargetPlatoon] = useState<string>('')
  const [loading, setLoading] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  // Group cadets by platoon
  const groupedByPlatoon: Record<string, Cadet[]> = {}
  if (!isUnassigned) {
    PLATOONS.forEach(p => groupedByPlatoon[p] = [])
  } else {
    groupedByPlatoon['Unassigned'] = []
  }

  cadets.forEach(cadet => {
    if (isUnassigned || !cadet.platoon) {
      const key = isUnassigned ? 'Unassigned' : 'No Platoon'
      if (!groupedByPlatoon[key]) groupedByPlatoon[key] = []
      groupedByPlatoon[key].push(cadet)
    } else {
      // If a cadet is in a platoon that no longer exists (e.g. 3rd Platoon), put them in No Platoon
      if (groupedByPlatoon[cadet.platoon]) {
        groupedByPlatoon[cadet.platoon].push(cadet)
      } else {
        if (!groupedByPlatoon['No Platoon']) groupedByPlatoon['No Platoon'] = []
        groupedByPlatoon['No Platoon'].push(cadet)
      }
    }
  })

  const toggleCadet = (id: string) => {
    if (!isEditMode) return
    const newSet = new Set(selectedCadets)
    if (newSet.has(id)) newSet.delete(id)
    else newSet.add(id)
    setSelectedCadets(newSet)
  }

  const handleAssign = async () => {
    if (selectedCadets.size === 0 || !targetCompany) return
    if (targetCompany !== '-- Unassign --' && !targetPlatoon) return
    
    setLoading(true)

    const updates = {
      company: targetCompany === '-- Unassign --' ? null : targetCompany,
      platoon: targetCompany === '-- Unassign --' ? null : targetPlatoon
    }

    const { error } = await supabase
      .from('cadets')
      .update(updates)
      .in('id', Array.from(selectedCadets))

    setLoading(false)

    if (error) {
      alert('Error assigning cadets: ' + error.message)
    } else {
      // Local optimistic update
      const updatedIds = Array.from(selectedCadets)
      setCadets(prev => prev.filter(c => !updatedIds.includes(c.id))) // Remove them from this view as they moved
      setSelectedCadets(new Set())
      setTargetCompany('')
      setTargetPlatoon('')
      setIsEditMode(false)
      router.refresh()
    }
  }

  const handleExportCSV = () => {
    const headers = [
      'Rank', 'Last Name', 'First Name', 'Gender', 'Birth Date', 
      'Course', 'Section', 'Address', 'Email', 'Platoon'
    ]
    
    const rows = cadets.map(c => [
      c.rank,
      toTitleCase(c.last_name),
      toTitleCase(c.first_name),
      c.gender || '',
      c.dob || '',
      c.course || '',
      c.section || '',
      c.barangay || '',
      c.email || '',
      c.platoon || 'Unassigned'
    ].map(field => `"${field}"`).join(','))
    
    const csvContent = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${companyName}_Company_Roster_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  return (
    <div className="relative">
      {/* Header Actions */}
      <div className="flex justify-end mb-6 gap-3">
        <button
          onClick={handleExportCSV}
          disabled={cadets.length === 0}
          className="flex items-center gap-2 bg-primary/10 text-primary border border-primary/50 px-4 py-2 rounded-md hover:bg-primary/20 transition-colors font-medium text-sm disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
        {canAssign && (
          <button
            onClick={() => {
              setIsEditMode(!isEditMode)
              if (isEditMode) setSelectedCadets(new Set()) // clear selection if toggling off
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-colors ${
              isEditMode 
                ? 'bg-destructive/20 text-destructive-foreground hover:bg-destructive/30 border border-destructive/50' 
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
            }`}
          >
            {isEditMode ? <ShieldAlert className="w-4 h-4" /> : <Settings2 className="w-4 h-4" />}
            {isEditMode ? 'Cancel Editing' : 'Manage Assignments'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Main List */}
        <div className={`space-y-6 ${isEditMode ? 'lg:col-span-3' : 'lg:col-span-4'}`}>
          {Object.entries(groupedByPlatoon).map(([platoonName, platoonCadets]) => {
            if (platoonCadets.length === 0 && isEditMode) return null // Hide empty platoons in edit mode to save space
            
            return (
              <div key={platoonName} className="bg-slate-900 border border-slate-800 rounded-lg shadow-xl overflow-hidden">
                <div className="bg-slate-950/50 p-4 border-b border-slate-800 flex justify-between items-center">
                  <h3 className="font-playfair font-semibold tracking-wider text-white uppercase flex items-center gap-2">
                    <ChevronRight className="w-5 h-5 text-primary" />
                    {platoonName}
                  </h3>
                  <span className="text-xs bg-slate-800 text-slate-400 px-2 py-1 rounded-full">
                    {platoonCadets.length} Cadets
                  </span>
                </div>
                
                {platoonCadets.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-sm">
                    No cadets currently assigned to this platoon.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4 bg-slate-900/50">
                    {platoonCadets.map(cadet => {
                      const isSelected = selectedCadets.has(cadet.id)
                      return (
                        <div 
                          key={cadet.id}
                          onClick={() => toggleCadet(cadet.id)}
                          className={`relative group flex flex-col p-4 rounded-lg border transition-all select-none overflow-hidden ${
                            isEditMode ? 'cursor-pointer hover:border-primary/50 hover:bg-slate-800/80' : 'bg-slate-900 border-slate-800'
                          } ${isSelected ? 'bg-primary/10 border-primary shadow-[0_0_15px_rgba(252,209,22,0.15)]' : 'border-slate-800'}`}
                        >
                          {/* Background Glow / Texture */}
                          <div className={`absolute -right-10 -top-10 w-24 h-24 rounded-full blur-2xl pointer-events-none transition-opacity ${isSelected ? 'bg-primary/20 opacity-100' : 'bg-slate-500/5 opacity-0 group-hover:opacity-100'}`}></div>

                          {/* Edit Mode Checkbox */}
                          {isEditMode && (
                            <div className="absolute top-3 right-3 z-10">
                              <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                                isSelected ? 'bg-primary border-primary' : 'bg-slate-950 border-slate-600 group-hover:border-primary/50'
                              }`}>
                                {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-slate-950" />}
                              </div>
                            </div>
                          )}

                          {/* Badge & Rank Header */}
                          <div className="flex items-center gap-3 mb-3 relative z-10">
                            <div className="bg-slate-950 p-2 rounded-md border border-slate-800 shadow-inner flex items-center justify-center min-w-[32px] min-h-[32px]">
                              <RankBadge rank={cadet.rank} showText={false} />
                            </div>
                            <div className="flex-1 min-w-0 pr-8">
                              <p className={`text-[10px] uppercase tracking-widest font-bold font-playfair truncate ${isSelected ? 'text-primary' : 'text-slate-500 group-hover:text-primary transition-colors'}`}>
                                {cadet.rank}
                              </p>
                            </div>
                          </div>

                          {/* Name */}
                          <div className="relative z-10">
                            <p className={`font-bold truncate text-lg leading-tight ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                              {toTitleCase(cadet.last_name)},
                            </p>
                            <p className={`font-medium truncate text-sm mt-0.5 ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                              {toTitleCase(cadet.first_name)}
                            </p>
                          </div>
                          
                          {/* ID Watermark */}
                          <div className="absolute bottom-2 right-3 opacity-20 text-[10px] font-mono pointer-events-none">
                            ID: {cadet.id.split('-')[0].toUpperCase()}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Edit Mode Sidebar */}
        {isEditMode && (
          <div className="lg:col-span-1">
            <div className="bg-slate-900 border border-primary/30 rounded-lg shadow-xl p-5 sticky top-8">
              <h3 className="font-playfair font-semibold tracking-wider text-white uppercase flex items-center gap-2 mb-4">
                <UserPlus className="w-5 h-5 text-primary" />
                Assign Personnel
              </h3>
              
              <div className="bg-slate-950 p-3 rounded-md border border-slate-800 mb-6">
                <p className="text-sm text-slate-400">Selected</p>
                <p className="text-2xl font-bold text-white">{selectedCadets.size}</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Target Company
                  </label>
                  <select
                    value={targetCompany}
                    onChange={(e) => {
                      setTargetCompany(e.target.value)
                      setTargetPlatoon('')
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md p-2 text-white text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                  >
                    <option value="">Select Company...</option>
                    {ALL_COMPANIES.map(c => (
                      <option key={c} value={c}>{c} Company</option>
                    ))}
                    <option value="-- Unassign --" className="text-destructive font-bold">-- Unassign --</option>
                  </select>
                </div>

                {targetCompany && targetCompany !== '-- Unassign --' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Target Platoon
                    </label>
                    <select
                      value={targetPlatoon}
                      onChange={(e) => setTargetPlatoon(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md p-2 text-white text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                    >
                      <option value="">Select Platoon...</option>
                      {PLATOONS.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  onClick={handleAssign}
                  disabled={selectedCadets.size === 0 || !targetCompany || (targetCompany !== '-- Unassign --' && !targetPlatoon) || loading}
                  className="w-full mt-4 bg-primary text-white py-2.5 rounded-md font-semibold tracking-wide hover:bg-primary/90 transition-colors disabled:opacity-50 flex justify-center items-center gap-2"
                >
                  {loading ? 'Processing...' : 'Execute Orders'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
