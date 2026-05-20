import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import BottomNav from '@/components/shared/BottomNav'
import NotificationBanner from '@/components/shared/NotificationBanner'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: 'Finance OS — Pantau Keuangan Usahamu',
  description: 'Aplikasi pencatatan keuangan sederhana untuk pemilik UMKM Indonesia.',
  manifest: '/manifest.json',
  themeColor: '#00C48C',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Finance OS',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id">
      <body className={`${inter.variable} font-sans antialiased bg-surface-bg text-[#1A1D1E]`}>
        {children}
        <BottomNav />
        <NotificationBanner />
      </body>
    </html>
  )
}
