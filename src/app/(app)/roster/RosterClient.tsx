'use client'

import { useState } from 'react'

import { useRouter } from 'next/navigation'
import { RankBadge } from '@/components/ui/RankBadge'
import { Download, Search } from 'lucide-react'

type Cadet = {
  id: string
  first_name: string
  last_name: string
  rank: string
  course: string
  section: string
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

const courses = ['All', 'BEED', 'BSED MATH', 'BSIT', 'BIT-ET', 'BIT-CT', 'BIT-AT', 'BSIE', 'BSHM']
const sections = ['All', '1A', '1B', '1C']

export default function RosterClient({ initialCadets }: { initialCadets: Cadet[] }) {
  const [courseFilter, setCourseFilter] = useState('All')
  const [sectionFilter, setSectionFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const router = useRouter()

  const filteredCadets = initialCadets.filter(cadet => {
    const matchCourse = courseFilter === 'All' || cadet.course === courseFilter
    const matchSection = sectionFilter === 'All' || cadet.section === sectionFilter
    const matchSearch = searchQuery === '' || 
      cadet.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cadet.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cadet.id.toLowerCase().includes(searchQuery.toLowerCase())
    return matchCourse && matchSection && matchSearch
  })

  const handleExportCSV = () => {
    const headers = ['Rank', 'Last Name', 'First Name', 'Course', 'Section', 'Company', 'Platoon']
    const rows = filteredCadets.map(c => [
      c.rank,
      toTitleCase(c.last_name),
      toTitleCase(c.first_name),
      c.course,
      c.section,
      c.company || 'Unassigned',
      c.platoon || 'Unassigned'
    ].map(field => `"${field}"`).join(','))
    
    const csvContent = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `Roster_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  return (
    <div className="space-y-5 relative z-10">
      {/* Filters Card */}
      <div className="flex flex-col md:flex-row md:items-end gap-5 p-5 bg-card border border-border rounded-none shadow-[0_4px_20px_rgba(0,0,0,0.3)] relative rounded-xl shadow-md">
        
        
        <div className="space-y-1.5">
          <label className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold">Course Filter</label>
          <select 
            value={courseFilter} 
            onChange={e => setCourseFilter(e.target.value)}
            className="rounded-none border border-border bg-[#031327] px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 min-w-[150px] font-buenard cursor-pointer"
          >
            {courses.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold">Section Filter</label>
          <select 
            value={sectionFilter} 
            onChange={e => setSectionFilter(e.target.value)}
            className="rounded-none border border-border bg-[#031327] px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 min-w-[150px] font-buenard cursor-pointer"
          >
            {sections.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="flex-1 max-w-md space-y-1.5">
          <label className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold">Search Cadets</label>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/80" />
            <input 
              type="text" 
              placeholder="Search by name or serial ID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-none border border-border bg-[#031327] pl-10 pr-3.5 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard"
            />
          </div>
        </div>

        <div className="ml-auto flex flex-col sm:flex-row items-stretch sm:items-end gap-4 w-full md:w-auto">
          <div className="text-right pb-1.5">
            <span className="text-[10px] font-mono text-muted-foreground/80 tracking-widest uppercase">
              REGISTRY // Showing {filteredCadets.length} of {initialCadets.length}
            </span>
          </div>
          <button
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-2 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/40 px-4 py-2 rounded-none transition-colors font-playfair tracking-widest uppercase text-xs font-bold cursor-pointer h-[38px] shadow-[0_2px_10px_rgba(252,209,22,0.05)]"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Table Container Card */}
      <div className="bg-card border border-border rounded-none overflow-hidden shadow-2xl shadow-black/45 relative rounded-xl shadow-md">
        
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-foreground border-collapse font-buenard">
            <thead className="bg-[#031327] text-[10px] uppercase text-muted-foreground border-b border-border font-playfair tracking-[0.2em]">
              <tr>
                <th className="px-6 py-4.5 font-semibold">Rank</th>
                <th className="px-6 py-4.5 font-semibold">Full Name</th>
                <th className="px-6 py-4.5 font-semibold">Course &amp; Section</th>
                <th className="px-6 py-4.5 font-semibold text-right">Tactical Assignment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {filteredCadets.map((cadet) => (
                <tr 
                  key={cadet.id} 
                  onClick={() => router.push(`/cadet/${cadet.id}`)}
                  className="hover:bg-secondary/25 transition-colors cursor-pointer group"
                >
                  <td className="px-6 py-4 align-middle">
                    <RankBadge rank={cadet.rank} />
                  </td>
                  <td className="px-6 py-4 font-semibold text-white whitespace-nowrap group-hover:text-primary transition-colors align-middle">
                    {toTitleCase(cadet.last_name)}, {toTitleCase(cadet.first_name)}
                  </td>
                  <td className="px-6 py-4 text-muted-foreground align-middle">
                    {cadet.course} // {cadet.section}
                  </td>
                  <td className="px-6 py-4 text-right align-middle">
                    {cadet.company && cadet.platoon ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-none text-[10px] font-mono bg-primary/10 text-primary border border-primary/20 uppercase tracking-wider font-semibold">
                        {cadet.company} - PLT {cadet.platoon}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-none text-[10px] font-mono bg-amber-500/10 text-amber-500 border border-amber-500/20 uppercase tracking-wider font-semibold">
                        Unassigned
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {filteredCadets.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-muted-foreground font-mono text-xs">
                    // NO CADET RECORDS FOUND MATCHING SELECTED TELEMETRY FILTERS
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
