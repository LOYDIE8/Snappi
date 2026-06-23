'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { createBrowserClient } from '@supabase/ssr'
import { Users, Shield, AlertTriangle, Calendar, ClipboardCheck, UserPlus, Clock, Edit2, Check, X } from 'lucide-react'
import { AreaChart, Area, CartesianGrid, ResponsiveContainer, YAxis, XAxis, Tooltip } from 'recharts'
import Link from 'next/link'
import { format } from 'date-fns'

export default function Dashboard() {
  const [stats, setStats] = useState({ cadets: 0, companies: 7, demerits: 0 })
  const [chartData, setChartData] = useState<any[]>([])
  const [needsAttention, setNeedsAttention] = useState<any[]>([])
  const [companyStrengths, setCompanyStrengths] = useState<Record<string, number>>({})
  
  // Next Formation State
  const [nextFormation, setNextFormation] = useState<any>(null)
  const [isEditingFormation, setIsEditingFormation] = useState(false)
  const [editForm, setEditForm] = useState({ date: '', formation_number: 1, semester: 'MS1' })
  const [updatingFormation, setUpdatingFormation] = useState(false)

  const [loading, setLoading] = useState(true)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    fetchStats()
  }, [])

  async function fetchStats() {
    setLoading(true)
    const { count: cadetCount } = await supabase.from('cadets').select('*', { count: 'exact', head: true })
    const { data: cadetsData } = await supabase.from('cadets').select('id, first_name, last_name, company, platoon, avatar_url')
    const { data: attendanceData } = await supabase.from('attendance').select('formation_number, status, demerits, cadet_id')
    const { data: nextFormationData } = await supabase.from('next_formation').select('*').eq('id', 1).single()
    
    // Process Next Formation
    if (nextFormationData) {
      setNextFormation(nextFormationData)
      setEditForm({
        date: nextFormationData.date,
        formation_number: nextFormationData.formation_number,
        semester: nextFormationData.semester
      })
    }

    // Process Company Strengths
    const strengths: Record<string, number> = { 'Alpha': 0, 'Bravo': 0, 'Charlie': 0, 'Delta': 0, 'Echo': 0, 'Foxtrot': 0, 'Golf': 0 }
    cadetsData?.forEach(cadet => {
      if (cadet.company && strengths[cadet.company] !== undefined) {
        strengths[cadet.company] += 1
      }
    })
    setCompanyStrengths(strengths)
    
    // Process Demerits and Needs Attention
    let totalDemerits = 0
    const cadetDemeritMap: Record<string, number> = {}

    attendanceData?.forEach(record => {
      if (record.demerits && record.demerits.length > 0) {
        const points = record.demerits.length * 5
        totalDemerits += points
        cadetDemeritMap[record.cadet_id] = (cadetDemeritMap[record.cadet_id] || 0) + points
      }
    })

    const attentionList = Object.keys(cadetDemeritMap)
      .map(cadetId => {
        const cadet = cadetsData?.find(c => c.id === cadetId)
        return {
          id: cadetId,
          name: cadet ? `${cadet.first_name} ${cadet.last_name}` : 'Unknown Cadet',
          company: cadet?.company || 'Unknown',
          points: cadetDemeritMap[cadetId]
        }
      })
      .sort((a, b) => b.points - a.points)
      .slice(0, 5) // Top 5
    
    setNeedsAttention(attentionList)
    
    // Process Chart Data
    const activeCompaniesCount = new Set(cadetsData?.map(c => c.company).filter(Boolean)).size
    let finalChartData: any[] = []
    
    if (attendanceData && attendanceData.length > 0) {
      const formations: Record<number, { total: number, present: number }> = {}
      attendanceData.forEach(record => {
        if (!formations[record.formation_number]) formations[record.formation_number] = { total: 0, present: 0 }
        formations[record.formation_number].total += 1
        if (record.status === 'Present') formations[record.formation_number].present += 1
      })
      
      finalChartData = Object.keys(formations).map(fNum => ({
        formation: `F${fNum}`,
        value: Math.round((formations[Number(fNum)].present / formations[Number(fNum)].total) * 100)
      })).sort((a, b) => Number(a.formation.replace('F', '')) - Number(b.formation.replace('F', '')))
    }

    setChartData(finalChartData)
    setStats({
      cadets: cadetCount || 0,
      companies: activeCompaniesCount || 0,
      demerits: totalDemerits
    })
    setLoading(false)
  }

  const handleUpdateFormation = async () => {
    setUpdatingFormation(true)
    const { error } = await supabase
      .from('next_formation')
      .update({
        date: editForm.date,
        formation_number: editForm.formation_number,
        semester: editForm.semester,
        updated_at: new Date().toISOString()
      })
      .eq('id', 1)
    
    if (!error) {
      setNextFormation({ ...nextFormation, ...editForm })
      setIsEditingFormation(false)
    }
    setUpdatingFormation(false)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh]">
        <div className="relative w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 font-playfair tracking-widest text-xs uppercase text-muted-foreground animate-pulse">Initializing Command Center...</p>
      </div>
    )
  }

  return (
    <div className="w-full relative z-10 font-buenard max-w-7xl mx-auto px-4 py-8">
      
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center gap-2 text-primary font-bold tracking-widest mb-1 uppercase text-xs">
          <span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse inline-block" />
          Command Overview
        </div>
        <h1 className="text-4xl font-playfair font-black tracking-wide text-foreground drop-shadow-sm">
          Dashboard
        </h1>
      </motion.div>

      {/* Asymmetrical Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Top Left: Next Formation Widget (Col span 7) */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="md:col-span-7 bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-xl border border-white/10 p-8 relative overflow-hidden flex flex-col justify-between min-h-[220px]"
        >
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>
          
          <div className="flex justify-between items-start relative z-10">
            <div>
              <div className="flex items-center gap-2 text-primary/80 font-bold tracking-widest mb-2 uppercase text-xs">
                <Calendar className="w-4 h-4" /> Upcoming Muster
              </div>
              <h2 className="text-3xl font-playfair font-bold text-white tracking-wider mb-1">
                Formation {nextFormation?.formation_number || '-'} of 15
              </h2>
              <p className="text-white/60 font-mono text-sm tracking-widest uppercase">
                Semester: {nextFormation?.semester || '---'}
              </p>
            </div>

            <button 
              onClick={() => setIsEditingFormation(!isEditingFormation)}
              className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-white/50 hover:text-white transition-colors"
            >
              {isEditingFormation ? <X className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="mt-6 relative z-10">
            <AnimatePresence mode="wait">
              {isEditingFormation ? (
                <motion.div 
                  key="edit"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap gap-4 items-end bg-black/20 p-4 rounded-xl border border-white/5"
                >
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-widest text-white/50">Date</label>
                    <input 
                      type="date" 
                      value={editForm.date}
                      onChange={e => setEditForm({...editForm, date: e.target.value})}
                      className="bg-black/40 border border-white/10 rounded p-2 text-white text-sm focus:border-primary outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-widest text-white/50">Form. #</label>
                    <input 
                      type="number" 
                      min="1" max="15"
                      value={editForm.formation_number}
                      onChange={e => setEditForm({...editForm, formation_number: parseInt(e.target.value)})}
                      className="bg-black/40 border border-white/10 rounded p-2 text-white text-sm w-20 focus:border-primary outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-widest text-white/50">Semester</label>
                    <select 
                      value={editForm.semester}
                      onChange={e => setEditForm({...editForm, semester: e.target.value})}
                      className="bg-black/40 border border-white/10 rounded p-2 text-white text-sm focus:border-primary outline-none"
                    >
                      <option value="MS1">MS1</option>
                      <option value="MS2">MS2</option>
                    </select>
                  </div>
                  <button 
                    onClick={handleUpdateFormation}
                    disabled={updatingFormation}
                    className="bg-primary text-primary-foreground p-2 px-4 rounded font-bold tracking-widest uppercase text-xs flex items-center gap-2 hover:bg-primary/90 transition-colors"
                  >
                    {updatingFormation ? <Clock className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Save
                  </button>
                </motion.div>
              ) : (
                <motion.div 
                  key="view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3 text-white/90"
                >
                  <Clock className="w-5 h-5 text-primary" />
                  <span className="text-2xl font-light tracking-wide">
                    {nextFormation?.date ? format(new Date(nextFormation.date), 'EEEE, MMMM do, yyyy') : 'No Date Set'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Top Right: Quick Actions (Col span 5) */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="md:col-span-5 bg-card border border-border rounded-2xl shadow-xl p-6 flex flex-col justify-center gap-3"
        >
          <div className="text-xs font-bold tracking-widest uppercase text-muted-foreground mb-2 px-1">
            Quick Actions
          </div>
          <Link href="/attendance" className="flex items-center gap-4 bg-primary/10 hover:bg-primary/20 text-primary p-4 rounded-xl transition-colors group">
            <div className="bg-primary/20 p-2 rounded-lg group-hover:scale-110 transition-transform">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold tracking-wide uppercase text-sm">Mark Attendance</span>
              <span className="text-xs text-primary/70">Record muster for today</span>
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/demerits" className="flex items-center gap-3 bg-secondary/30 hover:bg-secondary/50 text-foreground p-3 rounded-xl border border-border transition-colors group">
              <AlertTriangle className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
              <span className="font-semibold text-sm">Add Demerit</span>
            </Link>
            <Link href="/add-cadet" className="flex items-center gap-3 bg-secondary/30 hover:bg-secondary/50 text-foreground p-3 rounded-xl border border-border transition-colors group">
              <UserPlus className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" />
              <span className="font-semibold text-sm">Add Cadet</span>
            </Link>
          </div>
        </motion.div>

        {/* Middle Row: Companies Alpha-Golf (Col span 12) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:col-span-12"
        >
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-muted-foreground mb-3 px-2">
            <Shield className="w-4 h-4" /> Company Strength
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf'].map(company => (
              <div key={company} className="bg-card border border-border rounded-xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 transition-colors shadow-sm relative overflow-hidden group">
                <div className="absolute -right-1 -top-2 text-7xl font-playfair font-black text-primary/5 group-hover:text-primary/10 transition-colors pointer-events-none select-none z-0 leading-none">
                  {company[0]}
                </div>
                <span className="font-bold text-foreground text-sm tracking-wider uppercase mb-1 relative z-10">{company}</span>
                <span className="text-3xl font-playfair font-black text-primary relative z-10">{companyStrengths[company] || 0}</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 relative z-10">Cadets</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Bottom Left: Trend Chart (Col span 8) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="md:col-span-8 bg-card border border-border p-6 rounded-2xl shadow-xl min-h-[350px] flex flex-col"
        >
          <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
            <div>
              <h3 className="font-playfair font-bold tracking-wide text-foreground text-lg">
                Readiness Trend
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Attendance rate across recent formations
              </p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-playfair font-bold text-foreground">{stats.cadets}</span>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Total Personnel</p>
            </div>
          </div>
          
          <div className="flex-1 w-full min-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="attendanceGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c9a227" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#c9a227" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="formation" stroke="#64748b" fontSize={12} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} dy={10} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} dx={-10} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', borderWidth: '1px' }}
                  labelStyle={{ fontFamily: 'var(--font-buenard)', color: '#64748b', fontSize: '13px' }}
                  itemStyle={{ fontFamily: 'var(--font-playfair)', color: '#c9a227', fontSize: '15px', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="value" stroke="#c9a227" strokeWidth={3} fillOpacity={1} fill="url(#attendanceGlow)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Bottom Right: Needs Attention (Col span 4) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="md:col-span-4 bg-red-950/20 border border-red-900/30 rounded-2xl p-6 shadow-xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-16 opacity-5 pointer-events-none text-red-500">
            <AlertTriangle size={150} />
          </div>
          
          <div className="relative z-10 flex flex-col h-full">
            <div className="mb-6 border-b border-red-900/20 pb-4">
              <h3 className="font-playfair font-bold tracking-wide text-red-600 dark:text-red-400 text-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> Needs Attention
              </h3>
              <p className="text-sm text-red-800/70 dark:text-red-300/70 mt-1">
                Cadets with the highest accrued demerits
              </p>
            </div>

            <div className="flex-1 space-y-3">
              {needsAttention.length > 0 ? (
                needsAttention.map((cadet, i) => (
                  <div key={cadet.id} className="bg-white/50 dark:bg-black/20 border border-red-900/10 p-3 rounded-xl flex items-center justify-between group hover:border-red-500/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center text-red-600 font-bold text-xs">
                        {i + 1}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-foreground">{cadet.name}</p>
                        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{cadet.company} Co.</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-black text-red-600 dark:text-red-400">{cadet.points}</span>
                      <span className="text-[10px] block uppercase tracking-widest text-red-800/50 dark:text-red-300/50">Pts</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-50">
                  <Shield className="w-10 h-10 mb-2 text-emerald-500" />
                  <p className="font-bold text-sm">All Clear</p>
                  <p className="text-xs">No pending infractions.</p>
                </div>
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t border-red-900/20">
              <Link href="/demerits" className="block text-center text-xs font-bold uppercase tracking-widest text-red-600/80 hover:text-red-600 transition-colors">
                View Full Roster →
              </Link>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  )
}
