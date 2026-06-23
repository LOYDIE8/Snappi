'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { motion, useReducedMotion } from 'framer-motion'
import { AlertCircle } from 'lucide-react'
import { capitalizeWords } from '@/lib/utils'

export default function RegisterPage() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    // Call the database function to verify details and create user
    const { data: userId, error: rpcError } = await supabase.rpc('register_student', {
      p_student_id: studentId.trim(),
      p_first_name: capitalizeWords(firstName.trim()),
      p_last_name: capitalizeWords(lastName.trim()),
      p_email: email.trim().toLowerCase(),
      p_password: password
    })

    if (rpcError) {
      setError(rpcError.message.replace('Exception: ', ''))
      setLoading(false)
      return
    }

    if (userId) {
      // Auto login the student after successful registration
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })

      if (signInError) {
        setError('Account created, but auto-login failed. Please log in manually.')
        setLoading(false)
        router.push('/login')
      } else {
        router.push('/portal')
        router.refresh()
      }
    } else {
      setError('An unexpected error occurred. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-login-hero py-12 px-4">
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

      {/* Registration Form Reveal */}
      <motion.div
        className="z-20 w-full max-w-md"
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        animate={showForm ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 p-8 md:p-10 relative overflow-hidden">
          {/* Subtle top inner gradient light */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>

          <h2 className="text-xl font-playfair font-bold tracking-widest uppercase mb-6 text-white border-b border-white/10 pb-4">
            Student Registration
          </h2>
          
          <form onSubmit={handleRegister} className="space-y-4">
            {error && (
              <div className="bg-destructive/10 border-l-4 border-destructive text-foreground p-3 text-sm font-mono flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                  First Name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-sm rounded-none"
                  placeholder="e.g. Eye"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                  Last Name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-sm rounded-none"
                  placeholder="e.g. Misyu"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                Student ID
              </label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-sm rounded-none"
                placeholder="e.g. 8123458"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                Email Address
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
            
            <div className="space-y-2">
              <label className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-sm rounded-none"
                placeholder="Min 8 characters"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-playfair tracking-widest uppercase text-muted-foreground">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-input border border-border p-2 text-foreground focus:outline-none focus:border-primary transition-colors font-buenard text-sm rounded-none"
                placeholder="Match password"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-primary hover:bg-primary/90 text-primary-foreground font-playfair font-semibold tracking-widest uppercase p-3 transition-colors disabled:opacity-50 rounded-none"
            >
              {loading ? 'Verifying Identity...' : 'Register & Enter Portal'}
            </button>
            
            <div className="text-center mt-4 border-t border-border pt-4">
              <Link
                href="/login"
                className="text-xs font-playfair tracking-widest uppercase text-muted-foreground hover:text-primary transition-colors"
              >
                Already have an account? Login
              </Link>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  )
}
