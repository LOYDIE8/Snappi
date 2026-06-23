'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Activity } from 'lucide-react'

type AttendanceRecord = {
  formation_number: number
  status: string
}

export default function CadetAnalyticsClient({ attendance }: { attendance: AttendanceRecord[] }) {
  if (!attendance || attendance.length === 0) return null

  // Ensure we cover formations 1 to 15 (or up to the max recorded)
  const maxFormation = Math.max(...attendance.map(a => a.formation_number), 15)
  const chartData = Array.from({ length: maxFormation }, (_, i) => {
    const fNum = i + 1
    const record = attendance.find(a => a.formation_number === fNum)
    let score = 0
    if (record?.status === 'Present') score = 100
    if (record?.status === 'Excused') score = 50
    if (record?.status === 'Absent') score = 10
    
    return {
      name: `F${fNum}`,
      score,
      status: record?.status || 'No Data'
    }
  })

  const getBarColor = (status: string) => {
    if (status === 'Present') return '#fcd116' // Primary/Gold
    if (status === 'Excused') return '#eab308' // Yellow
    if (status === 'Absent') return '#ef4444' // Destructive
    return '#334155' // Muted/No Data
  }

  return (
    <div className="bg-card border border-border p-6 shadow-lg mb-8">
      <div className="flex items-center gap-3 mb-6 border-b border-border pb-4">
        <Activity className="w-6 h-6 text-primary" />
        <h2 className="text-2xl font-playfair font-bold tracking-widest uppercase text-foreground">Performance Analytics</h2>
      </div>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
            <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis hide domain={[0, 100]} />
            <Tooltip 
              cursor={{ fill: '#1e293b' }}
              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
              itemStyle={{ color: '#fff', fontWeight: 'bold' }}
              formatter={(value: any, name: any, props: any) => [props.payload.status, 'Status']}
            />
            <Bar dataKey="score" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.status)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-center gap-6 mt-4 text-xs font-playfair uppercase tracking-wider text-muted-foreground">
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#fcd116]"></span> Present</div>
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#eab308]"></span> Excused</div>
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#ef4444]"></span> Absent</div>
        <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#334155]"></span> No Data</div>
      </div>
    </div>
  )
}
