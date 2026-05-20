'use client'

import { useState, useEffect, useRef } from 'react'
import { Bell, CheckCheck, X } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface Notification {
  id: string
  type: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

function getNotifIcon(type: string): string {
  switch (type) {
    case 'daily_reminder': return '📝'
    case 'weekly_ready': return '📊'
    case 'spending_warning': return '⚠️'
    case 'insight_ready': return '💡'
    default: return '🔔'
  }
}

function getTimeAgo(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)

  if (diffMins < 1) return 'Baru saja'
  if (diffMins < 60) return `${diffMins}m lalu`
  if (diffHours < 24) return `${diffHours}j lalu`
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

function getNavigatePath(type: string): string {
  switch (type) {
    case 'daily_reminder': return '/transactions'
    case 'weekly_ready': return '/reports'
    case 'spending_warning': return '/dashboard'
    case 'insight_ready': return '/insights'
    default: return '/dashboard'
  }
}

export default function NotificationCenter() {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const hasFetched = useRef(false)

  const unreadCount = notifications.filter((n) => !n.is_read).length

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true
    fetchNotifications()
    // Also trigger notification generation
    generateNotifications()
  }, [])

  async function fetchNotifications() {
    setIsLoading(true)
    try {
      const res = await fetch('/api/notifications')
      const json = await res.json()
      if (json.success) setNotifications(json.data)
    } catch { /* silent */ }
    setIsLoading(false)
  }

  async function generateNotifications() {
    try {
      await fetch('/api/notifications', { method: 'POST' })
      // Re-fetch after generation
      const res = await fetch('/api/notifications')
      const json = await res.json()
      if (json.success) setNotifications(json.data)
    } catch { /* silent */ }
  }

  async function handleMarkRead(id: string) {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setNotifications((prev) =>
      prev.map((n) => n.id === id ? { ...n, is_read: true } : n)
    )
  }

  async function handleMarkAllRead() {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true }),
    })
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  function handleNotifClick(notif: Notification) {
    handleMarkRead(notif.id)
    setIsOpen(false)
    router.push(getNavigatePath(notif.type))
  }

  return (
    <>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-9 h-9 flex items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm"
        aria-label="Notifikasi"
      >
        <Bell size={16} strokeWidth={1.8} className="text-white" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-accent text-white text-[9px] font-bold rounded-full flex items-center justify-center min-w-[18px] min-h-[18px]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-[55]">
          <div className="absolute inset-0" onClick={() => setIsOpen(false)} />
          <div className="absolute top-0 right-0 left-0 max-w-[430px] mx-auto">
            <div className="mt-16 mx-4 bg-white rounded-3xl shadow-elevated overflow-hidden max-h-[70vh] flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-surface-border">
                <h3 className="text-[0.875rem] font-bold text-[#1A1D1E]">Notifikasi</h3>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="flex items-center gap-1 text-[0.6875rem] text-primary font-semibold px-2 py-1 rounded-lg hover:bg-primary-light"
                    >
                      <CheckCheck size={12} />
                      Baca semua
                    </button>
                  )}
                  <button onClick={() => setIsOpen(false)} className="p-1">
                    <X size={16} className="text-[#9CA3AF]" />
                  </button>
                </div>
              </div>

              {/* List */}
              <div className="overflow-y-auto flex-1">
                {isLoading ? (
                  <div className="p-5 animate-pulse space-y-3">
                    {[1, 2, 3].map((i) => <div key={i} className="h-14 bg-gray-100 rounded-xl" />)}
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <span className="text-3xl block mb-2">🔔</span>
                    <p className="text-[0.8125rem] text-[#9CA3AF]">Belum ada notifikasi</p>
                  </div>
                ) : (
                  <div className="divide-y divide-surface-border">
                    {notifications.map((notif) => (
                      <button
                        key={notif.id}
                        onClick={() => handleNotifClick(notif)}
                        className={`w-full text-left px-5 py-3.5 flex items-start gap-3 transition-colors ${
                          !notif.is_read ? 'bg-primary-light/30' : 'hover:bg-gray-50'
                        }`}
                      >
                        <span className="text-lg flex-shrink-0 mt-0.5">{getNotifIcon(notif.type)}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`text-[0.8125rem] leading-tight ${!notif.is_read ? 'font-semibold text-[#1A1D1E]' : 'font-medium text-[#6B7280]'}`}>
                            {notif.title}
                          </p>
                          <p className="text-[0.6875rem] text-[#9CA3AF] mt-0.5 truncate">{notif.message}</p>
                          <p className="text-[0.5625rem] text-[#D1D5DB] mt-1">{getTimeAgo(notif.created_at)}</p>
                        </div>
                        {!notif.is_read && (
                          <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-2" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
