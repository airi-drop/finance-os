'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { Insight, InsightType } from '@/types'
import PageHeader from '@/components/shared/PageHeader'

type FilterType = 'all' | InsightType

const FILTER_OPTIONS: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'cashflow', label: '💰 Arus Kas' },
  { value: 'profit', label: '📈 Profit' },
  { value: 'expense_warning', label: '⚠️ Pengeluaran' },
  { value: 'personal_spending', label: '👤 Pribadi' },
  { value: 'category', label: '📊 Kategori' },
]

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
    case 'cashflow': return { icon: '💰', border: 'border-l-blue-400', bg: 'bg-blue-50/50' }
    case 'profit': return { icon: '📈', border: 'border-l-green-400', bg: 'bg-green-50/50' }
    case 'expense_warning': return { icon: '⚠️', border: 'border-l-amber-400', bg: 'bg-amber-50/50' }
    case 'personal_spending': return { icon: '👤', border: 'border-l-red-400', bg: 'bg-red-50/50' }
    case 'category': return { icon: '📊', border: 'border-l-purple-400', bg: 'bg-purple-50/50' }
    default: return { icon: '💡', border: 'border-l-gray-400', bg: 'bg-gray-50/50' }
  }
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insight[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<FilterType>('all')
  const hasFetched = useRef(false)

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true

    async function loadInsights() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('insights')
        .select('*')
        .eq('user_id', user.id)
        .order('generated_at', { ascending: false })
        .limit(50)

      setInsights(data || [])
      setIsLoading(false)

      if (data && data.some((i) => !i.is_read)) {
        await supabase
          .from('insights')
          .update({ is_read: true })
          .eq('user_id', user.id)
          .eq('is_read', false)
      }
    }

    loadInsights()
  }, [])

  const filteredInsights = filter === 'all'
    ? insights
    : insights.filter((i) => i.insight_type === filter)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-bg pb-24">
        <div className="max-w-[430px] mx-auto">
          <PageHeader title="Insight Usaha ✨" subtitle="Analisis otomatis" />
          <div className="px-4 pt-4">
            <div className="animate-pulse space-y-4">
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((i) => <div key={i} className="h-8 bg-gray-200 rounded-full w-20" />)}
              </div>
              {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-gray-200 rounded-3xl" />)}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-bg pb-24">
      <div className="max-w-[430px] mx-auto">
        <PageHeader title="Insight Usaha ✨" subtitle="Analisis otomatis" />

        {/* Filter Pills */}
        <div className="px-4 py-3">
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setFilter(opt.value)}
                className={`flex-shrink-0 px-3.5 py-2 rounded-full text-[11px] font-semibold transition-all min-h-[34px] ${
                  filter === opt.value
                    ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-sm shadow-green-200'
                    : 'bg-white border border-gray-200 text-gray-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Insights List */}
        <div className="px-4 space-y-3">
          {filteredInsights.length === 0 ? (
            <div className="text-center py-16">
              <span className="text-5xl block mb-3">🔮</span>
              <p className="text-gray-500 text-base font-medium">Belum ada insight.</p>
              <p className="text-gray-400 text-sm mt-1">
                Insight muncul otomatis setelah kamu punya transaksi.
              </p>
            </div>
          ) : (
            filteredInsights.map((insight) => {
              const style = getInsightStyle(insight.insight_type)
              return (
                <div
                  key={insight.id}
                  className={`${style.bg} border border-gray-100 border-l-4 ${style.border} rounded-2xl p-4`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-xl flex-shrink-0">{style.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700 leading-relaxed font-medium">
                        {insight.content}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-2 font-medium">
                        {getTimeAgo(insight.generated_at)}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
