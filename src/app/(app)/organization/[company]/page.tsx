import { createClient } from '@/lib/supabase/server'
import CompanyClient from './CompanyClient'
import { Building2, ArrowLeft, Users } from 'lucide-react'
import NextLink from 'next/link'

export const dynamic = 'force-dynamic'

export default async function CompanyPage({ params }: { params: Promise<{ company: string }> }) {
  const resolvedParams = await params
  const companyName = decodeURIComponent(resolvedParams.company)
  const isUnassigned = companyName === 'Unassigned'

  const supabase = await createClient()

  // Get current user authorization
  const { data: { user } } = await supabase.auth.getUser()
  let canAssign = false
  
  if (user) {
    const { data: officer } = await supabase
      .from('officers')
      .select('rank')
      .eq('auth_user_id', user.id)
      .single()
      
    if (officer && ['LCDR', 'CDR', 'CAPT'].includes(officer.rank)) {
      canAssign = true
    }
  }

  // Fetch cadets based on company or unassigned status
  const query = supabase.from('cadets').select('*').order('last_name', { ascending: true })
  
  if (isUnassigned) {
    query.is('company', null)
  } else {
    query.eq('company', companyName)
  }

  const { data: cadets, error } = await query

  if (error) {
    return (
      <div className="text-destructive p-4 bg-destructive/10 rounded-md border border-destructive/20">
        Error loading company data: {error.message}
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <NextLink href="/organization" className="inline-flex items-center text-slate-400 hover:text-primary transition-colors text-sm font-semibold tracking-wider font-playfair uppercase mb-4">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Organizations
      </NextLink>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            {isUnassigned ? <Users className="h-8 w-8 text-primary" /> : <Building2 className="h-8 w-8 text-primary" />}
            {isUnassigned ? 'Unassigned Pool' : `${companyName} Company`}
          </h1>
          <p className="text-slate-400 mt-2">
            {isUnassigned 
              ? 'These cadets are awaiting unit assignments.' 
              : `Viewing the platoons and personnel of ${companyName} Company.`}
          </p>
        </div>
      </div>

      <CompanyClient 
        initialCadets={cadets || []} 
        canAssign={canAssign} 
        companyName={companyName} 
        isUnassigned={isUnassigned}
      />
    </div>
  )
}
