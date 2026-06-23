'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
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

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    const redirectToUrl = `${window.location.origin}/reset-password`

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectToUrl,
    })

    if (resetError) {
      setError(resetError.message)
      setLoading(false)
    } else {
      setSuccess(true)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-login-hero px-4">
      {/* Additional ambient gradient over the flag for better readability */}
      <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/80 via-transparent to-slate-900/60 z-0"></div>
      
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

      {/* Logo & Title */}
      <motion.div
        className="z-20 text-center mb-8"
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="mx-auto w-24 h-24 flex items-center justify-center mb-4 drop-shadow-[0_0_15px_rgba(252,209,22,0.6)]"
        >
          <img src="/images/navy-seal.png" alt="Philippine Navy Seal" className="w-full h-full object-contain" />
        </motion.div>
        <h1 className="text-4xl md:text-5xl font-playfair font-black text-white tracking-widest uppercase drop-shadow-md">
          SNAPPI
        </h1>
        <p className="mt-2 text-primary/90 font-playfair tracking-widest text-sm uppercase font-bold drop-shadow-sm">
          Semper Fortis
        </p>
      </motion.div>

      {/* Card Reveal */}
      <motion.div
        className="z-20 w-full max-w-md"
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        animate={showForm ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 p-8 md:p-10 relative overflow-hidden">
          {/* Subtle top inner gradient light */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>

          <h2 className="text-xl font-playfair font-bold tracking-widest uppercase mb-4 text-white border-b border-white/10 pb-4">
            Reset Password Request
          </h2>
          
          {success ? (
            <div className="space-y-4">
              <div className="bg-primary/10 border-l-4 border-primary text-foreground p-4 text-sm font-mono flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-primary">Request Transmitted Successfully</p>
                  <p className="text-muted-foreground text-xs font-buenard leading-relaxed">
                    A password reset link has been dispatched to <span className="text-foreground">{email}</span>. Please verify your inbox or spam folder.
                  </p>
                </div>
              </div>
              <div className="text-center mt-6">
                <Link
                  href="/login"
                  className="w-full inline-block text-center bg-primary hover:bg-primary/90 text-primary-foreground font-playfair font-semibold tracking-widest uppercase p-3 transition-colors rounded-none"
                >
                  Return to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleResetRequest} className="space-y-4">
              <p className="text-xs font-buenard text-muted-foreground mb-4">
                Input your registered email account below. The mainframe will dispatch an encrypted link to authenticate and reset your passkey credentials.
              </p>
              
              {error && (
                <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-3 text-sm font-mono flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              
              <div className="space-y-2">
                <label className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-sm rounded-none"
                  placeholder="e.g. email@example.com"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-6 bg-primary hover:bg-primary/90 text-primary-foreground font-playfair font-semibold tracking-widest uppercase p-3 transition-colors disabled:opacity-50 rounded-none"
              >
                {loading ? 'Transmitting Request...' : 'Send Reset Link'}
              </button>
              
              <div className="text-center mt-4 border-t border-border pt-4">
                <Link
                  href="/login"
                  className="text-xs font-playfair tracking-widest uppercase text-muted-foreground hover:text-primary transition-colors"
                >
                  Return to Access Portal
                </Link>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  )
}
