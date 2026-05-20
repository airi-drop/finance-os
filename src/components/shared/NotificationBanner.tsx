'use client'

import { useEffect, useState } from 'react'

export default function NotificationBanner() {
  const [isOffline, setIsOffline] = useState(false)

  useEffect(() => {
    function handleOffline() { setIsOffline(true) }
    function handleOnline() { setIsOffline(false) }

    // Cek status awal
    setIsOffline(!navigator.onLine)

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  if (!isOffline) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-[60] bg-red-500 text-white text-center py-2 px-4 text-sm font-medium">
      Koneksi bermasalah. Coba lagi nanti.
    </div>
  )
}
