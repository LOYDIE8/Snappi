'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Edit2, X, Trash2 } from 'lucide-react'

type Cadet = {
  id: string
  first_name: string
  last_name: string
  student_id: string | null
  rank: string
  gender: string | null
  course: string
  section: string
}

const COURSES = ['BEED', 'BSED MATH', 'BSIT', 'BIT-ET', 'BIT-CT', 'BIT-AT', 'BSIE', 'BSHM']
const SECTIONS = ['1A', '1B', '1C']
const RANKS = ['Midshipman', 'Midshipwoman', 'CDT', 'SN2', 'CPO', 'ENS', 'LTJG', 'LT', 'LCDR', 'CDR', 'CAPT']

export default function EditCadetModal({ cadet }: { cadet: Cadet }) {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  
  const [studentId, setStudentId] = useState(cadet.student_id || '')
  const [firstName, setFirstName] = useState(cadet.first_name)
  const [lastName, setLastName] = useState(cadet.last_name)
  const [rank, setRank] = useState(cadet.rank)
  const [gender, setGender] = useState(cadet.gender || 'Male')
  const [course, setCourse] = useState(cadet.course)
  const [section, setSection] = useState(cadet.section)
  
  const router = useRouter()
  const supabase = createClient()

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { error } = await supabase
      .from('cadets')
      .update({
        student_id: studentId,
        first_name: firstName,
        last_name: lastName,
        rank,
        gender,
        course,
        section
      })
      .eq('id', cadet.id)

    setLoading(false)
    if (error) {
      alert('Failed to update cadet: ' + error.message)
    } else {
      setIsOpen(false)
      router.refresh()
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this cadet? This will permanently erase their attendance and demerit records. This action cannot be undone.')) return
    
    setLoading(true)
    // Delete linked records first to prevent foreign key constraint errors
    await supabase.from('attendance').delete().eq('cadet_id', cadet.id)
    
    const { error } = await supabase.from('cadets').delete().eq('id', cadet.id)
    
    setLoading(false)
    if (error) {
      alert('Failed to delete cadet: ' + error.message)
    } else {
      setIsOpen(false)
      router.push('/roster')
    }
  }

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 px-4 py-2 text-xs font-playfair tracking-widest uppercase transition-colors"
      >
        <Edit2 className="w-4 h-4" />
        Edit Profile
      </button>
    )
  }

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
          <h2 className="font-playfair text-lg tracking-widest uppercase text-foreground">Edit Cadet Profile</h2>
          <div className="flex items-center gap-4">
            <button onClick={handleDelete} disabled={loading} className="text-destructive hover:text-destructive/80 transition-colors disabled:opacity-50" title="Delete Cadet">
              <Trash2 className="w-5 h-5" />
            </button>
            <button onClick={() => setIsOpen(false)} className="text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <form onSubmit={handleUpdate} className="p-6 space-y-4">
          <div className="space-y-1 bg-secondary/30 p-3 border border-border rounded-sm">
            <label className="text-xs font-playfair text-primary uppercase tracking-widest">Student ID</label>
            <input 
              required value={studentId} onChange={e => setStudentId(e.target.value)}
              className="w-full bg-input border border-border p-2 text-sm text-foreground focus:border-primary focus:outline-none font-mono" 
              placeholder="e.g. 2024-12345"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-playfair text-muted-foreground uppercase tracking-widest">First Name</label>
              <input 
                required value={firstName} onChange={e => setFirstName(e.target.value)}
                className="w-full bg-input border border-border p-2 text-sm text-foreground focus:border-primary focus:outline-none" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-playfair text-muted-foreground uppercase tracking-widest">Last Name</label>
              <input 
                required value={lastName} onChange={e => setLastName(e.target.value)}
                className="w-full bg-input border border-border p-2 text-sm text-foreground focus:border-primary focus:outline-none" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-playfair text-muted-foreground uppercase tracking-widest">Gender</label>
              <select 
                value={gender} onChange={e => setGender(e.target.value)}
                className="w-full bg-input border border-border p-2 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-playfair text-muted-foreground uppercase tracking-widest">Rank</label>
              <select 
                value={rank} onChange={e => setRank(e.target.value)}
                className="w-full bg-input border border-border p-2 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {RANKS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-playfair text-muted-foreground uppercase tracking-widest">Course</label>
              <select 
                value={course} onChange={e => setCourse(e.target.value)}
                className="w-full bg-input border border-border p-2 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-playfair text-muted-foreground uppercase tracking-widest">Section</label>
              <select 
                value={section} onChange={e => setSection(e.target.value)}
                className="w-full bg-input border border-border p-2 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {SECTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              type="button" onClick={() => setIsOpen(false)}
              className="flex-1 bg-secondary text-secondary-foreground py-2 font-playfair uppercase tracking-widest text-sm hover:bg-secondary/80"
            >
              Cancel
            </button>
            <button 
              type="submit" disabled={loading}
              className="flex-1 bg-primary text-primary-foreground py-2 font-playfair uppercase tracking-widest text-sm hover:bg-primary/90 disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
