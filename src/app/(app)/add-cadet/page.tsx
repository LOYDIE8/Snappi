'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react'
import { capitalizeWords } from '@/lib/utils'

const courses = ['BEED', 'BSED MATH', 'BSIT', 'BIT-ET', 'BIT-CT', 'BIT-AT', 'BSIE', 'BSHM']
const sections = ['1A', '1B', '1C']

export default function AddCadetPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    const form = e.currentTarget
    const formData = new FormData(form)
    const gender = formData.get('gender') as string
    const rank = gender === 'Male' ? 'Midshipman' : 'Midshipwoman'

    const data = {
      first_name: capitalizeWords(formData.get('first_name') as string),
      last_name: capitalizeWords(formData.get('last_name') as string),
      student_id: formData.get('student_id') as string,
      rank: rank,
      gender: gender,
      course: formData.get('course') as string,
      section: formData.get('section') as string,
      barangay: capitalizeWords(formData.get('barangay') as string),
      email: formData.get('email') as string || null,
      dob: `${formData.get('dob_year')}-${formData.get('dob_month')}-${formData.get('dob_day')}`,
    }

    const { error: insertError } = await supabase
      .from('cadets')
      .insert([data])

    if (insertError) {
      setError(insertError.message)
    } else {
      setSuccess(true)
      form.reset()
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 relative z-10">
      {/* Tactical Banner Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-playfair text-xs tracking-[0.2em] mb-2 uppercase font-bold">
            <span className="w-1.5 h-1.5 bg-primary animate-pulse inline-block" />
            Personnel Enrollment // Add Profile
          </div>
          <h1 className="text-4xl font-playfair font-black tracking-wider uppercase text-foreground drop-shadow-md flex items-center gap-3">
            <UserPlus className="h-8 w-8 text-primary" />
            Add New Cadet
          </h1>
          <p className="font-buenard text-muted-foreground text-xs md:text-sm mt-1">
            Register a new cadet into the registry. They will remain unassigned until designated to a Company/Platoon.
          </p>
        </div>
      </div>

      {/* Form Card */}
      <div className="bg-card border border-border rounded-none p-8 shadow-[0_4px_20px_rgba(0,0,0,0.3)] relative rounded-xl shadow-md">
        
        
        <form onSubmit={onSubmit} className="space-y-6">
          {error && (
            <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-4 rounded-none flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
              <p className="text-xs font-mono">ERROR: {error}</p>
            </div>
          )}
          {success && (
            <div className="bg-primary/10 border-l-4 border-primary text-foreground p-4 rounded-none flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary mt-0.5" />
              <p className="text-xs font-mono uppercase tracking-wider text-primary font-bold">Cadet successfully registered in the registry database.</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2 bg-[#021124] p-5 border border-border rounded-none mb-2">
              <label htmlFor="student_id" className="block text-[10px] font-playfair text-primary tracking-[0.15em] uppercase font-bold mb-1.5">
                Student ID (Required for Login)
              </label>
              <input 
                type="text" 
                name="student_id" 
                id="student_id" 
                required 
                placeholder="e.g.8123458" 
                className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-mono text-sm" 
              />
            </div>

            <div>
              <label htmlFor="first_name" className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">First Name</label>
              <input 
                type="text" 
                name="first_name" 
                id="first_name" 
                required 
                className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-sm" 
              />
            </div>
            <div>
              <label htmlFor="last_name" className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Last Name</label>
              <input 
                type="text" 
                name="last_name" 
                id="last_name" 
                required 
                className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-sm" 
              />
            </div>
            
            <div>
              <label htmlFor="gender" className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Gender</label>
              <select 
                name="gender" 
                id="gender" 
                required 
                className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-sm cursor-pointer"
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Date of Birth</label>
              <div className="flex gap-2">
                <select 
                  name="dob_month" 
                  required 
                  className="w-1/3 rounded-none border border-border bg-[#031327] px-2 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-xs cursor-pointer"
                >
                  <option value="">Month</option>
                  {Array.from({length: 12}, (_, i) => i + 1).map(m => (
                    <option key={m} value={m.toString().padStart(2, '0')}>
                      {new Date(0, m - 1).toLocaleString('default', { month: 'short' })}
                    </option>
                  ))}
                </select>
                <select 
                  name="dob_day" 
                  required 
                  className="w-1/3 rounded-none border border-border bg-[#031327] px-2 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-xs cursor-pointer"
                >
                  <option value="">Day</option>
                  {Array.from({length: 31}, (_, i) => i + 1).map(d => (
                    <option key={d} value={d.toString().padStart(2, '0')}>{d}</option>
                  ))}
                </select>
                <select 
                  name="dob_year" 
                  required 
                  className="w-1/3 rounded-none border border-border bg-[#031327] px-2 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-xs cursor-pointer"
                >
                  <option value="">Year</option>
                  {Array.from({length: 60}, (_, i) => new Date().getFullYear() - 15 - i).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="course" className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Course</label>
              <select 
                name="course" 
                id="course" 
                required 
                className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-sm cursor-pointer"
              >
                <option value="">Select Course</option>
                {courses.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="section" className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Section</label>
              <select 
                name="section" 
                id="section" 
                required 
                className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-sm cursor-pointer"
              >
                <option value="">Select Section</option>
                {sections.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="barangay" className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Barangay</label>
              <input 
                type="text" 
                name="barangay" 
                id="barangay" 
                required 
                className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-sm" 
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-[10px] font-playfair text-muted-foreground uppercase tracking-[0.15em] font-bold mb-1.5">Email (Optional)</label>
              <input 
                type="email" 
                name="email" 
                id="email" 
                className="w-full rounded-none border border-border bg-[#031327] px-3 py-2 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/20 font-buenard text-sm" 
              />
            </div>
          </div>

          <div className="pt-5 border-t border-border/40 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground border border-primary px-6 py-2.5 rounded-none transition-colors disabled:opacity-50 font-playfair font-semibold tracking-widest uppercase text-xs cursor-pointer shadow-[0_4px_12px_rgba(252,209,22,0.15)]"
            >
              {loading ? 'Registering...' : 'Register Cadet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
