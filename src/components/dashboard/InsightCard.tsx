'use client'

import { useState, useEffect, useRef } from 'react'
import { Insight } from '@/types'

interface InsightCardProps {
  insights: Insight[]
  onRefresh: () => Promise<void>
  status?: 'idle' | 'loading' | 'error'
}

function getTimeAgo(dateStr: string): string {
  const now = new Date()
  const date = new Date(dateStr)
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Baru saja'
  if (diffMins < 60) return `${diffMins} menit lalu`
  if (diffHours < 24) return `${diffHours} jam lalu`
  if (diffDays < 7) return `${diffDays} hari lalu`
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

function getInsightStyle(type: string): { icon: string; border: string; bg: string } {
  switch (type) {
    case 'cashflow': return { icon: '💰', border: 'border-l-[#4D9EFF]', bg: 'bg-[#EFF6FF]' }
    case 'profit': return { icon: '📈', border: 'border-l-[#00C48C]', bg: 'bg-[#E6FBF5]' }
    case 'expense_warning': return { icon: '⚠️', border: 'border-l-[#F59E0B]', bg: 'bg-[#FFFBEB]' }
    case 'personal_spending': return { icon: '👤', border: 'border-l-[#FF6B6B]', bg: 'bg-[#FFF0F0]' }
    case 'category': return { icon: '📊', border: 'border-l-purple-400', bg: 'bg-purple-50' }
    default: return { icon: '💡', border: 'border-l-gray-300', bg: 'bg-gray-50' }
  }
}

export default function InsightCard({ insights, onRefresh, status = 'idle' }: InsightCardProps) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (cooldown > 0) {
      timerRef.current = setTimeout(() => setCooldown((prev) => prev - 1), 1000)
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [cooldown])

  async function handleRefresh() {
    if (isRefreshing || cooldown > 0) return
    setIsRefreshing(true)
    await onRefresh()
    setIsRefreshing(false)
    setCooldown(30)
  }

  const isDisabled = isRefreshing || cooldown > 0
  const isAutoLoading = status === 'loading' && !isRefreshing

  return (
    <div>
      <div className="flex items-center justify-between mb-3 px-1">
        <h3 className="text-[0.8125rem] font-bold text-[#1A1D1E]">Insight Usaha ✨</h3>
        <button
          onClick={handleRefresh}
          disabled={isDisabled}
          className="text-[0.6875rem] text-primary font-semibold min-h-[32px] px-3 py-1 rounded-full bg-primary-light disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          {isRefreshing ? '⏳ Generating...' : cooldown > 0 ? `⏳ ${cooldown}s` : '🔄 Refresh'}
        </button>
      </div>

      {/* Auto-loading state */}
      {isAutoLoading && insights.length === 0 && (
        <div className="bg-primary-light border border-primary/10 rounded-3xl p-4 text-center animate-pulse">
          <p className="text-[0.75rem] text-primary font-medium">
            ✨ Menganalisis data usaha kamu...
          </p>
        </div>
      )}

      {/* Error state */}
      {status === 'error' && insights.length === 0 && (
        <div className="bg-surface-bg border border-surface-border rounded-3xl p-5 text-center">
          <span className="text-2xl block mb-2">😅</span>
          <p className="text-[0.8125rem] text-[#6B7280]">
            Insight belum bisa dimuat. Coba refresh nanti ya.
          </p>
        </div>
      )}

      {/* Empty state (no loading, no error) */}
      {status === 'idle' && insights.length === 0 && !isAutoLoading && (
        <div className="bg-surface-bg border border-surface-border rounded-3xl p-5 text-center">
          <span className="text-3xl block mb-2">🔮</span>
          <p className="text-[0.8125rem] text-[#6B7280] font-medium">Belum ada insight.</p>
          <p className="text-[0.6875rem] text-[#9CA3AF] mt-1">
            Tap &quot;Refresh&quot; untuk generate insight.
          </p>
        </div>
      )}

      {/* Insight list */}
      {insights.length > 0 && (
        <div className="space-y-2.5">
          {insights.map((insight) => {
            const style = getInsightStyle(insight.insight_type)
            return (
              <div
                key={insight.id}
                className={`${style.bg} border border-surface-border border-l-[3px] ${style.border} rounded-2xl p-4 animate-in fade-in duration-300`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-lg flex-shrink-0 mt-0.5">{style.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[0.8125rem] text-[#1A1D1E] leading-relaxed">{insight.content}</p>
                    <p className="text-[0.625rem] text-[#9CA3AF] mt-2 font-medium">
                      {getTimeAgo(insight.generated_at)}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
          <a href="/insights" className="block text-center text-[0.6875rem] text-primary font-semibold mt-3 py-2">
            Lihat semua insight →
          </a>
        </div>
      )}
    </div>
  )
}
