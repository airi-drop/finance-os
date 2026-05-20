'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { LayoutDashboard, ArrowLeftRight, BarChart2, Sparkles, Calculator } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { href: '/transactions', icon: ArrowLeftRight, label: 'Transaksi' },
  { href: '/reports', icon: BarChart2, label: 'Laporan' },
  { href: '/insights', icon: Sparkles, label: 'Insight' },
  { href: '/calculator', icon: Calculator, label: 'Kalkulator' },
]

const HIDDEN_PATHS = ['/login', '/register', '/onboarding']

export default function BottomNav() {
  const pathname = usePathname()

  if (HIDDEN_PATHS.some((p) => pathname.startsWith(p))) {
    return null
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white z-50 border-t border-surface-border" style={{ height: '64px' }}>
      <div className="max-w-[430px] mx-auto flex justify-around items-center h-full px-2">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1 min-w-[52px] min-h-[44px] justify-center relative"
            >
              {isActive && (
                <div className="absolute -top-2.5 w-5 h-1 bg-primary rounded-full" />
              )}
              <Icon
                size={22}
                strokeWidth={1.8}
                className={isActive ? 'text-primary' : 'text-[#9CA3AF]'}
              />
              <span className={`text-[9px] leading-none ${
                isActive ? 'text-primary font-semibold' : 'text-[#9CA3AF] font-medium'
              }`}>
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
