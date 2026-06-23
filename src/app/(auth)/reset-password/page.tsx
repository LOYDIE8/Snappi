'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, Lock } from 'lucide-react'

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [isForceReset, setIsForceReset] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const router = useRouter()
  const supabase = createClient()
  const shouldReduceMotion = useReducedMotion()

  useEffect(() => {
    if (shouldReduceMotion) {
      setShowForm(true)
    } else {
      const timer = setTimeout(() => setShowForm(true), 1500)
      return () => clearTimeout(timer)
    }
  }, [shouldReduceMotion])

  useEffect(() => {
    async function checkUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: officer } = await supabase
          .from('officers')
          .select('needs_password_reset')
          .eq('auth_user_id', user.id)
          .single()
        
        if (officer?.needs_password_reset) {
          setIsForceReset(true)
        }
      }
    }
    checkUser()
  }, [supabase])

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    setError(null)

    // Update password in auth.users
    const { data: authData, error: authError } = await supabase.auth.updateUser({
      password: password
    })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    if (authData.user) {
      // Check if user is an officer
      const { data: officer } = await supabase
        .from('officers')
        .select('id')
        .eq('auth_user_id', authData.user.id)
        .single()

      if (officer) {
        // Update needs_password_reset flag in public.officers
        const { error: dbError } = await supabase
          .from('officers')
          .update({ needs_password_reset: false })
          .eq('auth_user_id', authData.user.id)

        if (dbError) {
          console.error('Error updating officer record:', dbError)
          setError('Failed to update officer profile. Please contact admin.')
          setLoading(false)
          return
        }
        router.push('/dashboard')
      } else {
        // If cadet, direct to portal
        router.push('/portal')
      }

      router.refresh()
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-login-hero px-4">
      
      {/* Radar Sweep Effect */}
      {!shouldReduceMotion && (
        <motion.div
          className="absolute top-0 left-0 w-full h-1 bg-primary/50 shadow-[0_0_20px_rgba(252,209,22,0.8)] z-10"
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: '100vh', opacity: [0, 1, 1, 0] }}
          transition={{ duration: 3, ease: 'linear' }}
        />
      )}

      {/* Strong Diagonal Accent Line */}
      <div className="absolute top-0 right-0 w-full h-full pointer-events-none z-0">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full opacity-10">
          <polygon points="0,100 100,0 100,100" fill="#ffffff" />
          <line x1="0" y1="100" x2="100" y2="0" stroke="#fcd116" strokeWidth="0.2" />
        </svg>
      </div>

      {/* Logo Stamp */}
      <motion.div
        className="z-20 flex flex-col items-center"
        initial={shouldReduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 2 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, type: 'spring', bounce: 0.5, delay: shouldReduceMotion ? 0 : 0.5 }}
      >
        <div className="flex items-center gap-4 mb-2">
          <div className="relative w-14 h-14 bg-card rounded-full flex items-center justify-center border-2 border-primary shadow-[0_0_15px_rgba(252,209,22,0.3)]">
             <svg viewBox="0 0 24 24" className="w-8 h-8 fill-primary">
                <path d="M12 2L3 6v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V6l-9-4zm0 18.92c-4.04-1.14-7-5.36-7-9.92V7.4l7-3.11 7 3.11v4.52c0 4.56-2.96 8.78-7 9.92zm1-5.42v-2h-2v2h2zm-1-8.5c-1.1 0-2 .9-2 2 0 1.11.89 2 2 2s2-.89 2-2c0-1.1-.9-2-2-2z" />
             </svg>
          </div>
          <h1 className="text-6xl font-playfair font-bold italic tracking-[0.1em] text-foreground drop-shadow-md">
            SNAPPI
          </h1>
        </div>
        <p className="font-playfair text-muted-foreground tracking-[0.3em] uppercase text-sm mb-12">
          Cadet Management System
        </p>
      </motion.div>

      {/* Reset Password Card */}
      <motion.div
        className="z-20 w-full max-w-md"
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        animate={showForm ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 p-8 md:p-10 relative overflow-hidden">
          {/* Subtle top inner gradient light */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>

          <h2 className="text-xl font-playfair font-bold tracking-widest uppercase mb-2 text-white border-b border-white/10 pb-4">
            {isForceReset ? 'Action Required' : 'Reset Password'}
          </h2>
          
          <p className="text-xs font-buenard text-muted-foreground mb-6">
            {isForceReset 
              ? 'For security reasons, you must change your default password before accessing the system.' 
              : 'Enter your new password below to update and secure your account credentials.'}
          </p>
          
          <form className="space-y-4" onSubmit={handleReset}>
            {error && (
              <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-3 text-sm font-mono flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            
            <div className="space-y-2">
              <label htmlFor="password" className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                New Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-sm rounded-none"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="confirmPassword" className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-sm rounded-none"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-primary hover:bg-primary/90 text-primary-foreground font-playfair font-semibold tracking-widest uppercase p-3 transition-colors disabled:opacity-50 rounded-none"
            >
              {loading ? 'Updating Credentials...' : 'Submit New Password'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  )
}
