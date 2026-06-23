'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createBrowserClient } from '@supabase/ssr'
import { motion, useReducedMotion } from 'framer-motion'
import { Eye, EyeOff, Shield } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [activeTab, setActiveTab] = useState<'officer' | 'student'>('officer')
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  useEffect(() => {
    if (shouldReduceMotion) {
      setShowForm(true)
    } else {
      const timer = setTimeout(() => setShowForm(true), 150)
      return () => clearTimeout(timer)
    }
  }, [shouldReduceMotion])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: officer } = await supabase
          .from('officers')
          .select('id')
          .eq('auth_user_id', user.id)
          .single()

        if (officer) {
          router.push('/dashboard')
        } else {
          router.push('/portal')
        }
        router.refresh()
      } else {
        router.push('/login')
        setLoading(false)
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-login-hero font-buenard text-foreground overflow-hidden relative">
      {/* Additional ambient gradient over the flag for better readability */}
      <div className="absolute inset-0 bg-gradient-to-tr from-slate-950/80 via-transparent to-slate-900/60 z-0"></div>
      
      <motion.div
        className="z-10 w-full max-w-lg p-6 relative"
        initial={shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
        animate={showForm ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      >
        <div className="text-center mb-8">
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
        </div>

        {/* Glassmorphism Card Design */}
        <div className="bg-slate-900/60 backdrop-blur-md rounded-2xl shadow-2xl border border-white/10 p-8 md:p-10 relative overflow-hidden">
          
          {/* Subtle top inner gradient light */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-50"></div>

          <div className="flex border-b border-white/10 mb-8 relative">
            <button
              type="button"
              onClick={() => {
                setActiveTab('officer')
                setError(null)
              }}
              className={`flex-1 text-center pb-3 font-playfair font-bold tracking-widest uppercase transition-colors relative cursor-pointer text-xs ${
                activeTab === 'officer'
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-white'
              }`}
            >
              Officer Access
              {activeTab === 'officer' && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('student')
                setError(null)
              }}
              className={`flex-1 text-center pb-3 font-playfair font-bold tracking-widest uppercase transition-colors relative cursor-pointer text-xs ${
                activeTab === 'student'
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-white'
              }`}
            >
              Cadet Access
              {activeTab === 'student' && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="bg-destructive/20 border border-destructive/50 text-destructive-foreground p-3 text-sm rounded backdrop-blur-sm shadow-inner">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-playfair font-bold tracking-widest uppercase text-slate-300">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950/50 border border-white/10 rounded-lg p-3 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all text-sm placeholder:text-slate-500"
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-playfair font-bold tracking-widest uppercase text-slate-300">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-950/50 border border-white/10 rounded-lg p-3 pr-11 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all text-sm placeholder:text-slate-500"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-8 bg-gradient-to-r from-primary to-yellow-600 hover:from-primary/90 hover:to-yellow-600/90 text-primary-foreground font-playfair font-bold tracking-widest uppercase py-3.5 px-4 rounded-lg transition-all disabled:opacity-50 cursor-pointer shadow-lg shadow-primary/20 transform hover:-translate-y-0.5 active:translate-y-0 text-sm"
            >
              {loading ? 'Authenticating...' : 'Log In'}
            </button>

            <div className="flex justify-between items-center mt-6 pt-5 border-t border-white/10 text-xs font-playfair tracking-widest uppercase text-slate-400">
              {activeTab === 'student' && (
                <Link
                  href="/register"
                  className="hover:text-primary transition-colors font-bold"
                >
                  Sign Up
                </Link>
              )}
              <Link
                href="/forgot-password"
                className={`${activeTab === 'officer' ? 'mx-auto' : ''} hover:text-primary transition-colors font-bold`}
              >
                Recover Access
              </Link>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  )
}


