import Sidebar from '@/components/layout/Sidebar'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen">
      {/* Spacer for minimized sidebar width */}
      <div className="w-20 shrink-0 hidden md:block"></div>
      
      <div className="fixed inset-y-0 left-0 z-50">
        <Sidebar />
      </div>
      
      <main className="flex-1 overflow-y-auto relative w-full">
        {/* Background image is handled globally in globals.css */}
        
        <div className="mx-auto max-w-7xl p-8 relative z-10">
          {children}
        </div>
      </main>
    </div>
  )
}
