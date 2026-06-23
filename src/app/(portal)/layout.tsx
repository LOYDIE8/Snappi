'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { LogOut, Settings, User, MessageSquare } from 'lucide-react'

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const supabase = createClient()
  
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [cadetName, setCadetName] = useState<string>('')

  useEffect(() => {
    async function loadHeaderData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: cadet } = await supabase
          .from('cadets')
          .select('first_name, last_name, avatar_url')
          .eq('auth_user_id', user.id)
          .single()

        if (cadet) {
          setCadetName(`${cadet.first_name} ${cadet.last_name}`)
          if (cadet.avatar_url) {
            const { data } = supabase.storage.from('avatars').getPublicUrl(cadet.avatar_url)
            setAvatarUrl(data.publicUrl)
          }
        }
      }
    }
    loadHeaderData()
  }, [supabase])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex flex-col bg-transparent">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-card/85 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo & Branding */}
          <div className="flex items-center gap-3">
            <Link href="/portal" className="w-10 h-10 flex items-center justify-center drop-shadow-[0_0_8px_rgba(252,209,22,0.5)] hover:drop-shadow-[0_0_12px_rgba(252,209,22,0.8)] transition-all">
              <img src="/images/navy-seal.png" alt="Philippine Navy Seal" className="w-full h-full object-contain" />
            </Link>
            <div>
              <Link href="/portal" className="font-playfair font-bold italic tracking-wider text-xl text-foreground hover:text-primary transition-colors">SNAPPI</Link>
              <span className="ml-2 font-playfair text-xs uppercase tracking-widest text-muted-foreground border-l border-border pl-2 hidden xs:inline">Cadet Portal</span>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex items-center gap-4">
            {cadetName && (
              <div className="hidden sm:flex items-center gap-2 mr-2">
                {avatarUrl ? (
                  <img 
                    src={avatarUrl} 
                    alt="Cadet Avatar" 
                    className="w-7 h-7 rounded-full border border-primary object-cover shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 bg-primary/15 border border-primary/20 flex items-center justify-center rounded-full shrink-0">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                )}
                <span className="text-xs font-playfair uppercase tracking-widest text-muted-foreground font-semibold">
                  {cadetName}
                </span>
              </div>
            )}

            <Link
              href="/portal/bulletin"
              className="flex items-center gap-1.5 px-3 py-1.5 border border-border text-xs font-playfair tracking-wider uppercase hover:border-primary hover:text-primary hover:bg-primary/5 transition-all text-muted-foreground rounded-none"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bulletin</span>
            </Link>

            <Link
              href="/portal/settings"
              className="flex items-center gap-1.5 px-3 py-1.5 border border-border text-xs font-playfair tracking-wider uppercase hover:border-primary hover:text-primary hover:bg-primary/5 transition-all text-muted-foreground rounded-none"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </Link>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-1.5 border border-border text-xs font-playfair tracking-wider uppercase hover:border-destructive hover:text-destructive hover:bg-destructive/5 transition-all text-muted-foreground rounded-none"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative w-full overflow-y-auto">
        {/* Background image is handled globally in globals.css */}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
          {children}
        </div>
      </main>
    </div>
  )
}
