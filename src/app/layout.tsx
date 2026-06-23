import { Playfair_Display, Buenard } from 'next/font/google'
import './globals.css'

const buenard = Buenard({ 
  weight: ['400', '700'],
  subsets: ['latin'], 
  variable: '--font-buenard' 
})
const playfair = Playfair_Display({ 
  subsets: ['latin'],
  variable: '--font-playfair' 
})

export const metadata = {
  title: 'SNAPPI • Cadet Management',
  description: 'Military ROTC Cadet Management System',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${buenard.variable} ${playfair.variable}`}>
      <body className="bg-background text-foreground min-h-screen antialiased selection:bg-primary/30 selection:text-white font-buenard">
        {children}
      </body>
    </html>
  )
}
