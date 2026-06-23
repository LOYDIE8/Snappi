import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, User, ShieldAlert, ClipboardCheck, Building } from 'lucide-react'
import { RankBadge } from '@/components/ui/RankBadge'
import EditCadetModal from './EditCadetModal'
import CadetAnalyticsClient from './CadetAnalyticsClient'

function toTitleCase(str: string) {
  return str.replace(
    /\w\S*/g,
    function(txt) {
      return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    }
  )
}

export const dynamic = 'force-dynamic'

export default async function CadetProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params
  const cadetId = resolvedParams.id
  
  const supabase = await createClient()

  // Fetch Cadet Details
  const { data: cadet, error: cadetError } = await supabase
    .from('cadets')
    .select('*')
    .eq('id', cadetId)
    .single()

  if (cadetError || !cadet) {
    notFound()
  }

  // Fetch Attendance History along with officer email for demerits
  const { data: attendanceData } = await supabase
    .from('attendance')
    .select('*, officer:recorded_by (email)')
    .eq('cadet_id', cadetId)
    .order('semester', { ascending: false })
    .order('formation_number', { ascending: true })

  // Extract Demerits from attendance records
  const demeritsData: any[] = []
  attendanceData?.forEach(record => {
    if (record.demerits && record.demerits.length > 0) {
      record.demerits.forEach((infraction: string) => {
        demeritsData.push({
          id: `${record.id}-${infraction}`,
          infraction,
          date_issued: record.created_at,
          points: 5,
          officer: Array.isArray(record.officer) ? record.officer[0] : record.officer
        })
      })
    }
  })

  // Sort demerits by date descending
  demeritsData.sort((a, b) => new Date(b.date_issued).getTime() - new Date(a.date_issued).getTime())

  const totalDemerits = demeritsData.reduce((acc, curr) => acc + curr.points, 0) || 0

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Back button */}
      <div className="flex justify-between items-center">
        <Link href="/roster" className="inline-flex items-center text-sm font-playfair tracking-widest text-muted-foreground hover:text-foreground transition-colors uppercase">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Roster
        </Link>
        <EditCadetModal cadet={cadet} />
      </div>

      {/* Header Profile Card */}
      <div className="bg-card border-t-2 border-primary shadow-xl p-8 rounded-none relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <User className="w-32 h-32" />
        </div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center relative z-10 gap-6">
          <div className="space-y-4">
            <RankBadge rank={cadet.rank} />
            <div>
              <h1 className="text-4xl font-playfair font-bold text-foreground tracking-wide">
                {toTitleCase(cadet.last_name)}, {toTitleCase(cadet.first_name)}
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <p className="font-mono text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-sm text-sm font-semibold">
                  {cadet.student_id ? `ID: ${cadet.student_id}` : 'No Student ID'}
                </p>
                <p className="font-buenard text-muted-foreground">
                  {cadet.gender || 'Unknown'} • {cadet.course} - {cadet.section}
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-start md:items-end space-y-2">
            <div className="bg-secondary/50 border border-border px-4 py-2 rounded-sm flex items-center gap-3">
              <Building className="w-5 h-5 text-primary" />
              <div>
                <p className="text-xs font-playfair tracking-widest text-muted-foreground uppercase">Unit Assignment</p>
                <p className="font-semibold text-foreground">
                  {cadet.company && cadet.platoon ? `${cadet.company} Co. - ${cadet.platoon}` : 'Unassigned'}
                </p>
              </div>
            </div>
            {totalDemerits > 0 && (
              <div className="bg-destructive/10 border border-destructive/30 px-4 py-2 rounded-sm flex items-center gap-3 w-full">
                <ShieldAlert className="w-5 h-5 text-destructive" />
                <div>
                  <p className="text-xs font-playfair tracking-widest text-destructive uppercase">Active Demerits</p>
                  <p className="font-bold text-destructive">{totalDemerits} Points</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Analytics Chart */}
      <CadetAnalyticsClient attendance={attendanceData || []} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Attendance Section */}
        <div className="bg-card border border-border p-6 rounded-none shadow-lg">
          <div className="flex items-center gap-3 mb-6 border-b border-border pb-4">
            <ClipboardCheck className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-playfair font-bold tracking-widest uppercase text-foreground">Attendance Record</h2>
          </div>
          
          {attendanceData && attendanceData.length > 0 ? (
            <div className="grid grid-cols-5 gap-2">
              {attendanceData.map((record) => (
                <div key={record.id} className="bg-secondary/30 border border-border p-2 text-center rounded-sm">
                  <p className="text-xs font-playfair text-muted-foreground uppercase">F{record.formation_number}</p>
                  <p className={`font-bold text-sm ${
                    record.status === 'Present' ? 'text-primary' : 
                    record.status === 'Absent' ? 'text-destructive' : 'text-yellow-500'
                  }`}>
                    {record.status === 'Present' ? 'PR' : record.status === 'Absent' ? 'AB' : 'EX'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm font-buenard">No attendance records found for this cadet.</p>
          )}
        </div>

        {/* Demerits Section */}
        <div className="bg-card border border-border p-6 rounded-none shadow-lg">
          <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-6 h-6 text-destructive" />
              <h2 className="text-2xl font-playfair font-bold tracking-widest uppercase text-foreground">Infractions</h2>
            </div>
            <Link 
              href={`/demerits?cadet=${cadet.id}`}
              className="text-xs font-playfair bg-destructive text-destructive-foreground px-3 py-1.5 uppercase tracking-widest hover:bg-destructive/90 transition-colors"
            >
              Issue Demerit
            </Link>
          </div>

          {demeritsData && demeritsData.length > 0 ? (
            <div className="space-y-3">
              {demeritsData.map((demerit) => (
                <div key={demerit.id} className="bg-secondary/30 border border-border p-4 rounded-sm flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-foreground">{demerit.infraction}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(demerit.date_issued).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      <span className="font-playfair uppercase tracking-wider text-[10px]">Issued By:</span> {demerit.officer?.email || 'Unknown'}
                    </p>
                  </div>
                  <div className="bg-destructive/20 text-destructive px-3 py-1 border border-destructive/30 font-bold text-lg">
                    +{demerit.points}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm font-buenard">Clean record. No infractions logged.</p>
          )}
        </div>
      </div>
    </div>
  )
}
