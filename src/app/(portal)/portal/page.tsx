'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { motion, AnimatePresence } from 'framer-motion'
import { ClipboardCheck, ShieldAlert, User, Building, Calendar, Star, FileText, Upload, AlertCircle, CheckCircle2, Settings } from 'lucide-react'
import { RankBadge } from '@/components/ui/RankBadge'
import Link from 'next/link'

function toTitleCase(str: string) {
  if (!str) return ''
  return str.replace(
    /\w\S*/g,
    function(txt) {
      return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    }
  )
}

type Cadet = {
  id: string
  first_name: string
  last_name: string
  rank: string
  course: string
  section: string
  barangay: string
  student_id: string | null
  email: string | null
  dob: string
  company: string | null
  platoon: string | null
  avatar_url: string | null
}

type AttendanceRecord = {
  id: string
  formation_number: number
  status: 'Present' | 'Absent' | 'Excused'
  created_at: string
  demerits: string[] | null
  excuse_status: 'Pending' | 'Approved' | 'Rejected' | null
  excuse_reason: string | null
  excuse_file_path: string | null
  officers: {
    rank: string
    last_name: string
  } | null
}

export default function PortalPage() {
  const [cadet, setCadet] = useState<Cadet | null>(null)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Excuse Submission Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedFormation, setSelectedFormation] = useState<number | null>(null)
  const [excuseReason, setExcuseReason] = useState('')
  const [excuseFile, setExcuseFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const supabase = createClient()

  const loadPortalData = async () => {
    try {
      // 1. Get logged-in user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) {
        setError('User session not found. Please log in again.')
        setLoading(false)
        return
      }

      // 2. Fetch corresponding cadet profile
      const { data: cadetData, error: cadetError } = await supabase
        .from('cadets')
        .select('*')
        .eq('auth_user_id', user.id)
        .single()

      if (cadetError || !cadetData) {
        console.error('Error fetching cadet profile:', cadetError)
        setError('Cadet profile records not found. Please contact administration.')
        setLoading(false)
        return
      }

      setCadet(cadetData)

      // Resolve avatar URL
      if (cadetData.avatar_url) {
        const { data } = supabase.storage.from('avatars').getPublicUrl(cadetData.avatar_url)
        setAvatarUrl(data.publicUrl)
      } else {
        setAvatarUrl(null)
      }

      // 3. Fetch cadet's attendance & demerits
      const { data: attData, error: attError } = await supabase
        .from('attendance')
        .select('id, formation_number, status, created_at, demerits, excuse_status, excuse_reason, excuse_file_path, officers(rank, last_name)')
        .eq('cadet_id', cadetData.id)
        .order('formation_number', { ascending: true })

      if (attError) {
        console.error('Error fetching attendance:', attError)
      } else {
        setAttendance(attData as any || [])
      }

      setLoading(false)
    } catch (err: any) {
      console.error('Portal loading error:', err)
      setError('A system error occurred while retrieving portal data.')
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPortalData()
  }, [supabase])

  const openExcuseModal = (formationNum: number) => {
    setSelectedFormation(formationNum)
    setExcuseReason('')
    setExcuseFile(null)
    setSubmitSuccess(false)
    setSubmitError(null)
    setIsModalOpen(true)
  }

  const handleExcuseSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!cadet || !selectedFormation || !excuseReason) return

    setSubmitting(true)
    setSubmitError(null)

    try {
      let filePath = null

      // 1. Upload excuse letter if file selected
      if (excuseFile) {
        const fileExt = excuseFile.name.split('.').pop()
        const fileName = `${cadet.id}/F${selectedFormation}_${Date.now()}.${fileExt}`
        
        const { error: uploadError } = await supabase.storage
          .from('excuse-letters')
          .upload(fileName, excuseFile)

        if (uploadError) {
          throw new Error('Failed to upload file attachment: ' + uploadError.message)
        }
        filePath = fileName
      }

      // 2. Update the existing attendance record
      const { error: updateError } = await supabase
        .from('attendance')
        .update({
          excuse_reason: excuseReason.trim(),
          excuse_file_path: filePath,
        })
        .eq('cadet_id', cadet.id)
        .eq('formation_number', selectedFormation)

      if (updateError) {
        throw new Error('Failed to update attendance record: ' + updateError.message)
      }

      setSubmitSuccess(true)
      setExcuseReason('')
      setExcuseFile(null)
      
      // Reload portal data to update dashboard view
      await loadPortalData()
      
      // Auto close modal after 1.5 seconds
      setTimeout(() => {
        setIsModalOpen(false)
      }, 1500)

    } catch (err: any) {
      console.error('Excuse submission error:', err)
      setSubmitError(err.message || 'An error occurred during submission.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="relative w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="font-playfair tracking-widest text-xs uppercase text-muted-foreground">Syncing tactical dashboard...</p>
      </div>
    )
  }

  if (error || !cadet) {
    return (
      <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-6 font-mono text-sm max-w-xl mx-auto mt-12">
        <p className="font-bold text-destructive mb-2">SYSTEM ERROR</p>
        <p>{error || 'Access denied.'}</p>
      </div>
    )
  }

  // Pre-fill 15 formations
  const fullAttendance = Array.from({ length: 15 }, (_, i) => {
    const formationNum = i + 1
    const record = attendance.find(a => a.formation_number === formationNum)
    return {
      formation_number: formationNum,
      status: record ? record.status : 'Unrecorded',
      created_at: record ? record.created_at : null,
      demerits: record ? record.demerits : null,
      excuse_status: record ? record.excuse_status : null,
      officer: record ? record.officers : null
    }
  })

  // Calculations
  const presentCount = fullAttendance.filter(a => a.status === 'Present').length
  const excusedCount = fullAttendance.filter(a => a.status === 'Excused').length
  const absentCount = fullAttendance.filter(a => a.status === 'Absent').length
  
  // Demerits compiled from attendance
  const demeritLogs: { id: string; infraction: string; date: string; officer: string; formation: number }[] = []
  let demeritPoints = 0

  attendance.forEach(record => {
    if (record.demerits && record.demerits.length > 0) {
      record.demerits.forEach((infraction, idx) => {
        demeritPoints += 5
        demeritLogs.push({
          id: `${record.id}-${idx}`,
          infraction,
          date: record.created_at,
          officer: record.officers ? `${record.officers.rank} ${record.officers.last_name}` : 'Unknown',
          formation: record.formation_number
        })
      })
    }
  })

  return (
    <div className="space-y-8 w-full relative z-10 font-buenard">
      
      {/* Tactical Banner Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-border pb-6 gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary font-playfair text-xs tracking-[0.2em] mb-2 uppercase font-bold">
            <span className="w-1.5 h-1.5 bg-primary animate-pulse inline-block" />
            Cadet Operations Console // Personal Registry
          </div>
          <h1 className="text-4xl font-playfair font-black tracking-wider uppercase text-foreground drop-shadow-md">
            Cadet Dashboard
          </h1>
          <p className="font-buenard text-muted-foreground text-xs md:text-sm mt-1">
            Real-time status check, unit assignments, and official credentials.
          </p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
          <Link
            href="/portal/settings"
            className="flex items-center gap-1.5 px-3 py-1.5 border border-border text-xs font-playfair tracking-widest uppercase hover:border-primary hover:text-primary hover:bg-primary/5 transition-all text-muted-foreground rounded-none cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings Panel</span>
          </Link>
          <div className="bg-[#082142] border border-border px-4 py-2 font-mono text-[10px] text-primary tracking-widest rounded-none">
            SECURE CONNECTION ACTIVE
          </div>
        </div>
      </div>

      {/* Profile summary card */}
      <div className="bg-card border border-border shadow-xl p-8 rounded-none relative overflow-hidden rounded-xl shadow-md">
        
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <User className="w-32 h-32 text-muted-foreground" />
        </div>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center relative z-10 gap-6">
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Cadet Avatar"
                className="w-24 h-24 rounded-none border border-border bg-[#021124] p-1 object-cover shrink-0 shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 bg-[#021124] border border-border flex items-center justify-center rounded-none shrink-0 shadow-lg relative">
                <User className="w-12 h-12 text-muted-foreground/50" />
                <div className="absolute inset-0 border border-primary/20 pointer-events-none" />
              </div>
            )}
            
            <div className="space-y-3">
              <RankBadge rank={cadet.rank} />
              <div>
                <h2 className="text-4xl font-playfair font-black text-foreground tracking-wide uppercase drop-shadow-md">
                  {toTitleCase(cadet.last_name)}, {toTitleCase(cadet.first_name)}
                </h2>
                
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <p className="font-mono text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-xs font-semibold">
                    {cadet.student_id ? `SN: ${cadet.student_id}` : 'No Serial Number'}
                  </p>
                  <p className="font-mono text-muted-foreground text-xs uppercase tracking-wider">
                    {cadet.course} // SEC {cadet.section}
                  </p>
                  <span className="text-muted-foreground/30">•</span>
                  <p className="font-buenard text-muted-foreground text-xs uppercase">
                    BRGY. {cadet.barangay}
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <div className="bg-[#021124] border border-border px-4 py-3 rounded-none flex items-center gap-3 flex-1 sm:flex-none">
              <Building className="w-5 h-5 text-primary shrink-0" />
              <div>
                <p className="text-[9px] font-playfair tracking-widest text-muted-foreground uppercase font-bold">Assigned Unit</p>
                <p className="font-semibold text-xs text-foreground tracking-wider uppercase">
                  {cadet.company && cadet.platoon ? `${cadet.company} Co. // ${cadet.platoon}` : 'Unassigned Pool'}
                </p>
              </div>
            </div>
            
            <div className="bg-[#021124] border border-border px-4 py-3 rounded-none flex items-center gap-3 flex-1 sm:flex-none">
              <Calendar className="w-5 h-5 text-primary shrink-0" />
              <div>
                <p className="text-[9px] font-playfair tracking-widest text-muted-foreground uppercase font-bold">Birth Date</p>
                <p className="font-semibold text-xs text-foreground tracking-wider uppercase">
                  {cadet.dob ? new Date(cadet.dob).toLocaleDateString(undefined, { dateStyle: 'medium' }).toUpperCase() : 'Unknown'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Quick Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Attendance Readiness Card */}
        <div className="bg-card border border-border p-6 rounded-none shadow-md relative overflow-hidden rounded-xl shadow-md">
          
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <ClipboardCheck size={64} />
          </div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-playfair font-bold tracking-widest uppercase text-muted-foreground">
              Formation Readiness
            </h3>
            <span className="text-[9px] font-mono bg-primary/10 text-primary border border-primary/20 px-2 py-1 tracking-wider uppercase font-semibold">
              MS1/MS2 Semester
            </span>
          </div>
          <div className="flex items-baseline gap-4 mt-2">
            <span className="text-5xl font-playfair font-black text-foreground">{presentCount}</span>
            <span className="text-muted-foreground font-mono text-xs uppercase tracking-wider">/ 15 Formations Attended</span>
          </div>
          
          <div className="grid grid-cols-3 gap-2 mt-6 pt-4 border-t border-border/40">
            <div>
              <p className="text-[9px] font-playfair tracking-widest text-muted-foreground uppercase font-bold">Present</p>
              <p className="text-xl font-playfair font-bold text-primary">{presentCount}</p>
            </div>
            <div>
              <p className="text-[9px] font-playfair tracking-widest text-muted-foreground uppercase font-bold">Excused</p>
              <p className="text-xl font-playfair font-bold text-yellow-500">{excusedCount}</p>
            </div>
            <div>
              <p className="text-[9px] font-playfair tracking-widest text-muted-foreground uppercase font-bold">Absent</p>
              <p className="text-xl font-playfair font-bold text-destructive">{absentCount}</p>
            </div>
          </div>
        </div>

        {/* Demerit Penalty Scorecard */}
        <div className={`bg-card border p-6 rounded-none shadow-md relative overflow-hidden rounded-xl shadow-md ${
          demeritPoints > 0 ? 'border-destructive/40' : 'border-border'
        }`}>
          <div className="corner-bottom" style={demeritPoints > 0 ? ({ borderColor: 'var(--accent)' } as any) : undefined} />
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <ShieldAlert size={64} className={demeritPoints > 0 ? 'text-destructive' : ''} />
          </div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-playfair font-bold tracking-widest uppercase text-muted-foreground">
              Disciplinary Standing
            </h3>
            {demeritPoints > 0 ? (
              <span className="text-[9px] font-mono bg-destructive/15 text-destructive border border-destructive/25 px-2.5 py-1.5 animate-pulse uppercase tracking-wider font-semibold">
                PENALTY APPLIED
              </span>
            ) : (
              <span className="text-[9px] font-mono bg-primary/10 text-primary border border-primary/20 px-2.5 py-1.5 uppercase tracking-wider font-semibold">
                EXCELLENT RECORD
              </span>
            )}
          </div>
          <div className="flex items-baseline gap-4 mt-2">
            <span className={`text-5xl font-playfair font-black ${
              demeritPoints > 0 ? 'text-destructive' : 'text-foreground'
            }`}>
              {demeritPoints}
            </span>
            <span className="text-muted-foreground font-mono text-xs uppercase tracking-wider">Active Demerit Points</span>
          </div>

          <div className="mt-6 pt-4 border-t border-border/40 text-xs text-muted-foreground leading-relaxed font-buenard">
            {demeritPoints > 0 
              ? `You have accumulated ${demeritPoints} penalty points. Ensure clean logs to avoid administrative review.`
              : 'Your record is currently clear of all disciplinary infractions. Carry on, Cadet.'}
          </div>
        </div>

      </div>

      {/* Main Grid: 15 Formations Details & Infractions Log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* 15 Formations Attendance Cards (Takes 2 columns) */}
        <div className="bg-card border border-border p-6 rounded-none shadow-lg lg:col-span-2 relative rounded-xl shadow-md">
          
          <div className="flex items-center gap-3 mb-6 border-b border-border/50 pb-4">
            <ClipboardCheck className="w-5 h-5 text-primary" />
            <h3 className="text-xl font-playfair font-bold tracking-widest uppercase text-foreground">
              Attendance Checklist
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {fullAttendance.map((session) => (
              <div 
                key={session.formation_number} 
                className={`border p-3.5 flex flex-col justify-between min-h-[120px] rounded-none transition-all ${
                  session.status === 'Present' ? 'bg-primary/5 border-primary/20 hover:bg-primary/10' :
                  session.status === 'Absent' ? 'bg-destructive/5 border-destructive/20 hover:bg-destructive/10' :
                  session.status === 'Excused' ? 'bg-yellow-500/5 border-yellow-500/20 hover:bg-yellow-500/10' :
                  'bg-[#021124]/40 border-border hover:bg-secondary/15'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-mono tracking-wider text-muted-foreground font-bold">F{session.formation_number}</span>
                  {session.status === 'Present' && <Star size={10} className="text-primary fill-primary" />}
                </div>

                <div className="my-1.5">
                  <p className={`font-playfair font-bold text-xs uppercase tracking-wider ${
                    session.status === 'Present' ? 'text-primary' :
                    session.status === 'Absent' ? 'text-destructive' :
                    session.status === 'Excused' ? 'text-yellow-500' :
                    'text-muted-foreground'
                  }`}>
                    {session.status}
                  </p>
                  
                  {session.status === 'Excused' && session.excuse_status && (
                    <span className={`text-[8px] font-mono uppercase tracking-widest border px-1 block w-max mt-0.5 ${
                      session.excuse_status === 'Approved' ? 'bg-primary/10 text-primary border-primary/20' :
                      session.excuse_status === 'Rejected' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                      'bg-yellow-500/10 text-yellow-500 border-yellow-500/20 animate-pulse'
                    }`}>
                      {session.excuse_status}
                    </span>
                  )}
                  
                  {session.status !== 'Unrecorded' ? (
                    <p className="text-[9px] text-muted-foreground font-mono truncate mt-1">
                      {session.officer ? `${session.officer.rank} ${session.officer.last_name}` : 'Officer'}
                    </p>
                  ) : (
                    <p className="text-[9px] text-muted-foreground/30 font-mono mt-1">// No logs</p>
                  )}
                </div>

                {/* Submit Excuse button */}
                {session.status === 'Excused' && session.excuse_status === 'Pending' && (
                  <button
                    onClick={() => openExcuseModal(session.formation_number)}
                    className="w-full mt-2 border border-border hover:border-primary text-[9px] font-playfair tracking-widest uppercase py-1 hover:text-primary hover:bg-primary/5 transition-all text-muted-foreground text-center rounded-xl shadow-md cursor-pointer"
                  >
                    Submit / Update Excuse
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Infractions Log (Takes 1 column) */}
        <div className="bg-card border border-border p-6 rounded-none shadow-lg relative rounded-xl shadow-md">
          
          <div className="flex items-center gap-3 mb-6 border-b border-border/50 pb-4">
            <ShieldAlert className="w-5 h-5 text-destructive" />
            <h3 className="text-xl font-playfair font-bold tracking-widest uppercase text-foreground">
              Infractions Log
            </h3>
          </div>

          {demeritLogs.length > 0 ? (
            <div className="space-y-3 max-h-[360px] overflow-y-auto pr-2 custom-scrollbar">
              {demeritLogs.map((log) => (
                <div key={log.id} className="bg-[#021124]/40 border border-border/60 p-3.5 rounded-none flex justify-between items-start gap-3">
                  <div className="space-y-1">
                    <h4 className="font-bold text-xs text-foreground leading-tight">{log.infraction}</h4>
                    <p className="text-[9px] text-muted-foreground font-mono">
                      {new Date(log.date).toLocaleDateString()} • FORMATION {log.formation}
                    </p>
                    <p className="text-[9px] text-muted-foreground font-mono">
                      <span className="uppercase text-[8px] tracking-wider text-muted-foreground/60">Issued By:</span> {log.officer}
                    </p>
                  </div>
                  <div className="bg-destructive/15 text-destructive border border-destructive/25 px-2 py-0.5 font-bold font-playfair text-[10px] tracking-wider shrink-0 rounded-none">
                    +5 PTS
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 border border-dashed border-border/85 text-muted-foreground text-xs font-mono leading-relaxed">
              // NO INFRACTIONS LOGGED
              <br />
              THANK YOU FOR YOUR DISCIPLINE, CADET.
            </div>
          )}
        </div>

      </div>

      {/* Excuse Submission Modal */}
      <AnimatePresence>
        {isModalOpen && selectedFormation !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border border-t-4 border-t-primary max-w-md w-full shadow-2xl p-6 relative rounded-none overflow-hidden rounded-xl shadow-md"
            >
              
              
              {/* Radar sweep line inside modal */}
              <div className="absolute top-0 left-0 w-full h-[1px] bg-primary/40 shadow-[0_0_10px_#fcd116] animate-pulse"></div>

              <h3 className="text-base font-playfair font-bold tracking-widest uppercase text-foreground border-b border-border/40 pb-2 mb-4">
                Excuse Letter Submission (F{selectedFormation})
              </h3>

              {submitSuccess ? (
                <div className="space-y-4 py-4 text-center">
                  <div className="bg-primary/10 border border-primary/20 p-5 flex flex-col items-center gap-2 rounded-none">
                    <CheckCircle2 className="w-8 h-8 text-primary animate-bounce" />
                    <p className="font-playfair font-bold tracking-wider text-primary uppercase text-xs">TRANSMISSION COMPLETED</p>
                    <p className="text-[11px] text-muted-foreground font-buenard">Your excuse details and documents have been logged. Refreshing dashboard...</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleExcuseSubmit} className="space-y-4">
                  {submitError && (
                    <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-3 text-[11px] font-mono flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-playfair tracking-widest uppercase text-muted-foreground font-bold">
                      Explanation / Reason
                    </label>
                    <textarea
                      value={excuseReason}
                      onChange={(e) => setExcuseReason(e.target.value)}
                      className="w-full h-24 bg-[#031327] border border-border p-3.5 text-foreground focus:outline-none focus:border-primary transition-all font-buenard text-xs rounded-none resize-none"
                      placeholder="Explain the circumstances surrounding your absence..."
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-playfair tracking-widest uppercase text-muted-foreground font-bold">
                      Supporting Document (Optional)
                    </label>
                    <div className="flex items-center justify-center w-full">
                      <label className="flex flex-col items-center justify-center w-full h-24 border border-dashed border-border hover:border-primary cursor-pointer transition-all bg-[#031327]">
                        <div className="flex flex-col items-center justify-center pt-4 pb-4 px-4 text-center">
                          <Upload className="w-6 h-6 text-muted-foreground/60 mb-2 group-hover:text-primary" />
                          <p className="text-[10px] text-muted-foreground font-buenard truncate max-w-[280px]">
                            {excuseFile ? excuseFile.name : 'Upload PDF or image attachment'}
                          </p>
                        </div>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setExcuseFile(e.target.files[0])
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-3 justify-end pt-3 border-t border-border/40 mt-6">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setIsModalOpen(false)}
                      className="px-4 py-2 border border-border text-xs font-playfair tracking-widest uppercase text-muted-foreground hover:border-foreground hover:text-foreground transition-all rounded-none cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-6 py-2 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-playfair tracking-widest uppercase transition-colors disabled:opacity-50 rounded-none flex items-center gap-1.5 cursor-pointer shadow-[0_4px_12px_rgba(252,209,22,0.15)]"
                    >
                      {submitting ? 'Transmitting...' : 'Submit Request'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
