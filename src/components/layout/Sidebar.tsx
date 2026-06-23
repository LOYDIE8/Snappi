'use client'

import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { LayoutDashboard, Users, UserPlus, ClipboardList, LogOut, FileText, MessageSquare } from 'lucide-react'
import { createBrowserClient } from '@supabase/ssr'
import { useRouter } from 'next/navigation'
import NextLink from 'next/link'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Roster', href: '/roster', icon: Users },
  { name: 'Organization', href: '/organization', icon: Users },
  { name: 'Attendance', href: '/attendance', icon: ClipboardList },
  { name: 'Letters', href: '/letters', icon: FileText },
  { name: 'Bulletin', href: '/bulletin', icon: MessageSquare },
  { name: 'Add Cadet', href: '/add-cadet', icon: UserPlus },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="group flex flex-col w-20 hover:w-64 transition-[width] duration-300 ease-in-out bg-card border-r border-border min-h-screen overflow-hidden shadow-2xl shadow-black/50 z-50">
      
      {/* Sidebar Header / Logo */}
      <div className="h-20 flex items-center border-b border-border w-64 overflow-hidden shrink-0">
        <div className="w-20 flex justify-center shrink-0">
          <div className="relative h-12 w-12 flex items-center justify-center overflow-hidden drop-shadow-[0_0_8px_rgba(252,209,22,0.5)] group-hover:drop-shadow-[0_0_15px_rgba(252,209,22,0.8)] transition-all duration-300">
            <img src="/images/navy-seal.png" alt="Philippine Navy Seal" className="w-full h-full object-contain relative z-10" />
          </div>
        </div>
        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100 shrink-0 ml-1">
          <h1 className="text-2xl font-playfair font-black tracking-[0.2em] text-white whitespace-nowrap drop-shadow-md uppercase">
            SNAPPI
          </h1>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 py-6 space-y-1 w-64 overflow-y-auto overflow-x-hidden">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          
          return (
            <NextLink key={item.name} href={item.href} className="relative block">
              {isActive && (
                <motion.div
                  layoutId="activeNav"
                  className="absolute inset-y-0 left-0 right-0 bg-[#12345e]/30 border-l-[3px] border-l-primary border-y border-y-border/40"
                  initial={false}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className={`relative flex items-center py-3.5 font-playfair font-semibold tracking-wider uppercase transition-colors group/item cursor-pointer ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}>
                <div className="w-20 flex justify-center shrink-0 group-hover/item:scale-110 transition-transform">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-xs tracking-widest whitespace-nowrap ml-1">
                  {item.name}
                </span>
              </span>
            </NextLink>
          )
        })}
      </nav>

      {/* Logout Action */}
      <div className="border-t border-border w-64 shrink-0 bg-[#021124]/40">
        <button
          onClick={handleLogout}
          className="flex items-center w-full py-5 font-playfair font-semibold tracking-wider uppercase text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-all group/logout cursor-pointer"
        >
          <div className="w-20 flex justify-center shrink-0 group-hover/logout:scale-110 transition-transform">
            <LogOut className="h-5 w-5" />
          </div>
          <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-xs tracking-widest whitespace-nowrap ml-1">
            Secure Logout
          </span>
        </button>
      </div>
    </div>
  )
}
