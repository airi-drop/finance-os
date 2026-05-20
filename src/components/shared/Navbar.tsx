'use client'

import { getGreeting } from '@/lib/utils'
import { Settings } from 'lucide-react'
import Link from 'next/link'
import NotificationCenter from './NotificationCenter'

interface NavbarProps {
  name: string
  businessName: string
}

export default function Navbar({ name, businessName }: NavbarProps) {
  return (
    <div className="bg-gradient-to-r from-primary to-primary-dark px-5 pt-8 pb-6 flex items-start justify-between">
      <div>
        <p className="text-[0.75rem] text-white/70 font-medium">{getGreeting()} 👋</p>
        <h1 className="text-[1.125rem] font-bold text-white mt-0.5">{name || 'teman'}</h1>
        <p className="text-[0.6875rem] text-white/60 mt-0.5">{businessName || 'Usaha Saya'}</p>
      </div>
      <div className="flex items-center gap-2">
        <NotificationCenter />
        <Link
          href="/settings"
          className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm"
          aria-label="Pengaturan"
        >
          <Settings size={16} strokeWidth={1.8} className="text-white" />
        </Link>
      </div>
    </div>
  )
}
