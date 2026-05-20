'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { Transaction } from '@/types'
import { formatRupiah, calculateHealthStatus } from '@/lib/utils'
import PageHeader from '@/components/shared/PageHeader'
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, LineChart, Line } from 'recharts'
import { Download, Share2 } from 'lucide-react'
import ShareModal from '@/components/reports/ShareModal'

type TabType = 'daily' | 'weekly' | 'monthly'

export default function ReportsPage() {
  const [tab, setTab] = useState<TabType>('daily')
  const [isLoading, setIsLoading] = useState(true)
  const [transactions, setTransactions] = useState<Transaction[]>([])

  // Daily state
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  // Weekly state
  const [selectedWeekIdx, setSelectedWeekIdx] = useState(0)

  // Monthly state
  const [selectedMonth, setSelectedMonth] = useState(
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
  )

  const [weeklyReport, setWeeklyReport] = useState<{ ai_summary?: string } | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [businessName, setBusinessName] = useState('')

  const hasFetched = useRef(false)
  const supabase = createClient()

  // Fetch all transactions for the user (we filter client-side for simplicity)
  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setIsLoading(false); return }

      const { data } = await supabase
        .from('transactions')
        .select('*, category:categories(*)')
        .eq('user_id', user.id)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })

      setTransactions(data || [])

      // Fetch business name
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('business_name')
        .eq('id', user.id)
        .single()
      if (profile) setBusinessName(profile.business_name)

      setIsLoading(false)
    }
    load()
  }, [supabase])

  // === HELPERS ===
  function getFilteredTxs(startDate: string, endDate: string) {
    return transactions.filter(
      (t) => t.transaction_date >= startDate && t.transaction_date <= endDate
    )
  }

  function calcSummary(txs: Transaction[]) {
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expense = txs.filter((t) => t.type === 'expense' && !t.is_personal).reduce((s, t) => s + Number(t.amount), 0)
    const personal = txs.filter((t) => t.type === 'expense' && t.is_personal).reduce((s, t) => s + Number(t.amount), 0)
    return { income, expense, personal, profit: income - expense }
  }

  function getCategoryBreakdown(txs: Transaction[]) {
    const map: Record<string, number> = {}
    txs.filter((t) => t.type === 'expense').forEach((t) => {
      const name = t.category?.name || 'Lainnya'
      map[name] = (map[name] || 0) + Number(t.amount)
    })
    return Object.entries(map).sort(([, a], [, b]) => b - a).map(([name, amount]) => ({ name, amount }))
  }

  // === WEEK HELPERS ===
  function getWeekRange(weeksAgo: number) {
    const now = new Date()
    const dayOfWeek = now.getDay()
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    const monday = new Date(now)
    monday.setDate(now.getDate() - diffToMonday - (weeksAgo * 7))
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    return { start: monday.toISOString().split('T')[0], end: sunday.toISOString().split('T')[0] }
  }

  // === EXPORT ===
  async function handleExportPeriod() {
    let url = '/api/export/transactions?month=all'
    if (tab === 'daily') {
      const month = selectedDate.substring(0, 7)
      url = `/api/export/transactions?month=${month}`
    } else if (tab === 'weekly') {
      const { start } = getWeekRange(selectedWeekIdx)
      const month = start.substring(0, 7)
      url = `/api/export/transactions?month=${month}`
    } else {
      url = `/api/export/transactions?month=${selectedMonth}`
    }

    try {
      const res = await fetch(url)
      if (!res.ok) return
      const blob = await res.blob()
      const disposition = res.headers.get('Content-Disposition') || ''
      const filenameMatch = disposition.match(/filename="(.+)"/)
      const filename = filenameMatch ? filenameMatch[1] : 'export.csv'
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = filename
      a.click()
      URL.revokeObjectURL(blobUrl)
    } catch { /* silent */ }
  }

  async function handleGenerateWeekly() {
    setIsGenerating(true)
    try {
      const res = await fetch('/api/ai/weekly-summary', { method: 'POST' })
      const json = await res.json()
      if (json.success && json.data) setWeeklyReport(json.data)
    } catch { /* silent */ }
    setIsGenerating(false)
  }

  // === RENDER ===
  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-bg pb-24">
        <div className="max-w-[430px] mx-auto">
          <PageHeader title="Laporan" subtitle="Ringkasan performa bisnis" />
          <div className="px-4 pt-4 animate-pulse space-y-4">
            <div className="h-10 bg-gray-200 rounded-2xl" />
            <div className="h-32 bg-gray-200 rounded-3xl" />
            <div className="h-40 bg-gray-200 rounded-3xl" />
          </div>
        </div>
      </div>
    )
  }

  // Current data based on tab
  let currentTxs: Transaction[] = []
  let summary = { income: 0, expense: 0, personal: 0, profit: 0 }
  let breakdown: Array<{ name: string; amount: number }> = []

  if (tab === 'daily') {
    currentTxs = getFilteredTxs(selectedDate, selectedDate)
    summary = calcSummary(currentTxs)
    breakdown = getCategoryBreakdown(currentTxs)
  } else if (tab === 'weekly') {
    const { start, end } = getWeekRange(selectedWeekIdx)
    currentTxs = getFilteredTxs(start, end)
    summary = calcSummary(currentTxs)
    breakdown = getCategoryBreakdown(currentTxs)
  } else {
    const monthStart = `${selectedMonth}-01`
    const monthEnd = `${selectedMonth}-31`
    currentTxs = getFilteredTxs(monthStart, monthEnd)
    summary = calcSummary(currentTxs)
    breakdown = getCategoryBreakdown(currentTxs)
  }

  const maxCatAmount = breakdown[0]?.amount || 1
  const healthStatus = calculateHealthStatus(summary.income, summary.expense)
  void healthStatus // Used for future status display

  // Daily comparison vs average
  let dailyComparison = ''
  if (tab === 'daily') {
    const monthStart = `${selectedDate.substring(0, 7)}-01`
    const monthEnd = `${selectedDate.substring(0, 7)}-31`
    const monthTxs = getFilteredTxs(monthStart, monthEnd)
    const monthExpense = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const daysInMonth = new Date(parseInt(selectedDate.substring(0, 4)), parseInt(selectedDate.substring(5, 7)), 0).getDate()
    const avgDaily = monthExpense / daysInMonth
    const todayExpense = currentTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    if (avgDaily > 0 && todayExpense > 0) {
      const pct = ((todayExpense - avgDaily) / avgDaily * 100).toFixed(0)
      if (Number(pct) > 0) {
        dailyComparison = `Hari ini pengeluaran ${pct}% di atas rata-rata harian kamu`
      } else if (Number(pct) < 0) {
        dailyComparison = `Hari ini pengeluaran ${Math.abs(Number(pct))}% di bawah rata-rata harian`
      }
    }
  }

  // Monthly chart data (weekly breakdown within month)
  const monthlyChartData: Array<{ label: string; income: number; expense: number }> = []
  if (tab === 'monthly') {
    for (let w = 1; w <= 4; w++) {
      const wStart = `${selectedMonth}-${String((w - 1) * 7 + 1).padStart(2, '0')}`
      const wEnd = `${selectedMonth}-${String(Math.min(w * 7, 28)).padStart(2, '0')}`
      const wTxs = getFilteredTxs(wStart, wEnd)
      const wSummary = calcSummary(wTxs)
      monthlyChartData.push({ label: `Mg ${w}`, income: wSummary.income, expense: wSummary.expense })
    }
  }

  // Personal spending data for monthly tab
  const personalTxsThisMonth = tab === 'monthly'
    ? currentTxs.filter((t) => t.type === 'expense' && t.is_personal)
    : []

  // Personal spending trend (3 bulan terakhir)
  const personalTrend: Array<{ month: string; amount: number }> = []
  if (tab === 'monthly') {
    for (let i = 2; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const mTxs = transactions.filter(
        (t) => t.type === 'expense' && t.is_personal && t.transaction_date.startsWith(m)
      )
      const total = mTxs.reduce((s, t) => s + Number(t.amount), 0)
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
      personalTrend.push({ month: monthNames[d.getMonth()], amount: total })
    }
  }

  // Perbandingan personal spending vs bulan lalu
  let personalVsLastMonth = 0
  if (tab === 'monthly' && personalTrend.length >= 2) {
    const current = personalTrend[personalTrend.length - 1].amount
    const prev = personalTrend[personalTrend.length - 2].amount
    if (prev > 0) personalVsLastMonth = ((current - prev) / prev) * 100
  }

  return (
    <div className="min-h-screen bg-surface-bg pb-24">
      <div className="max-w-[430px] mx-auto">
        <PageHeader title="Laporan" subtitle="Ringkasan performa bisnis" />

        <div className="px-4 pt-4 space-y-4">
          {/* Tab Selector */}
          <div className="flex gap-1 bg-white rounded-2xl p-1.5 shadow-card">
            {(['daily', 'weekly', 'monthly'] as TabType[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-2.5 rounded-xl text-[0.6875rem] font-semibold transition-all min-h-[36px] ${
                  tab === t ? 'bg-primary text-white shadow-sm' : 'text-[#6B7280]'
                }`}
              >
                {t === 'daily' ? 'Harian' : t === 'weekly' ? 'Mingguan' : 'Bulanan'}
              </button>
            ))}
          </div>

          {/* Period Selector */}
          {tab === 'daily' && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-[0.8125rem] bg-white focus:outline-none focus:border-primary"
            />
          )}
          {tab === 'weekly' && (
            <select
              value={selectedWeekIdx}
              onChange={(e) => setSelectedWeekIdx(parseInt(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-[0.8125rem] bg-white focus:outline-none focus:border-primary"
            >
              {[0, 1, 2, 3, 4].map((i) => {
                const { start, end } = getWeekRange(i)
                const label = i === 0 ? 'Minggu ini' : i === 1 ? 'Minggu lalu' : `${i} minggu lalu`
                return <option key={i} value={i}>{label} ({start} — {end})</option>
              })}
            </select>
          )}
          {tab === 'monthly' && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-[0.8125rem] bg-white focus:outline-none focus:border-primary"
            />
          )}

          {currentTxs.length === 0 ? (
            <div className="text-center py-12">
              <span className="text-5xl block mb-3">📋</span>
              <p className="text-[#6B7280] text-[0.8125rem]">Belum ada transaksi di periode ini.</p>
            </div>
          ) : (
            <>
              {/* Summary Card */}
              <div className="bg-gradient-to-br from-primary to-primary-dark rounded-3xl p-5 text-white">
                <div className="text-center mb-3">
                  <p className="text-[0.625rem] text-white/70 uppercase tracking-wider font-semibold">Profit</p>
                  <p className="text-[1.75rem] font-bold mt-0.5" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatRupiah(summary.profit)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/20">
                  <div className="text-center">
                    <p className="text-[0.625rem] text-white/60 uppercase">Pemasukan</p>
                    <p className="text-[0.875rem] font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatRupiah(summary.income)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[0.625rem] text-white/60 uppercase">Pengeluaran</p>
                    <p className="text-[0.875rem] font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatRupiah(summary.expense)}</p>
                  </div>
                </div>
              </div>

              {/* Daily comparison */}
              {tab === 'daily' && dailyComparison && (
                <div className="bg-info-light border border-info/20 rounded-2xl p-3">
                  <p className="text-[0.75rem] text-info font-medium">📊 {dailyComparison}</p>
                </div>
              )}

              {/* Monthly Chart */}
              {tab === 'monthly' && monthlyChartData.length > 0 && (
                <div className="bg-white rounded-3xl shadow-card p-5">
                  <h3 className="text-[0.8125rem] font-bold text-[#1A1D1E] mb-3">Per Minggu</h3>
                  <ResponsiveContainer width="100%" height={120}>
                    <BarChart data={monthlyChartData} barGap={3} barSize={12}>
                      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                      <YAxis hide />
                      <Tooltip formatter={(value) => formatRupiah(Number(value))} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '11px' }} />
                      <Bar dataKey="income" fill="#00C48C" radius={[5, 5, 5, 5]} name="Masuk" />
                      <Bar dataKey="expense" fill="#FF6B6B" radius={[5, 5, 5, 5]} name="Keluar" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Category Breakdown */}
              {breakdown.length > 0 && (
                <div className="bg-white rounded-3xl shadow-card p-5">
                  <h3 className="text-[0.8125rem] font-bold text-[#1A1D1E] mb-3">Pengeluaran per Kategori</h3>
                  <div className="space-y-3">
                    {breakdown.map((cat) => (
                      <div key={cat.name} className="space-y-1">
                        <div className="flex justify-between text-[0.75rem]">
                          <span className="text-[#6B7280]">{cat.name}</span>
                          <span className="font-semibold text-[#1A1D1E]" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatRupiah(cat.amount)}</span>
                        </div>
                        <div className="h-2 bg-surface-bg rounded-full overflow-hidden">
                          <div className="h-full bg-accent rounded-full" style={{ width: `${(cat.amount / maxCatAmount) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Weekly AI Summary */}
              {tab === 'weekly' && (
                weeklyReport?.ai_summary ? (
                  <div className="bg-white rounded-3xl shadow-card p-5 border-l-4 border-l-primary">
                    <div className="flex items-start gap-3">
                      <span className="text-lg">✨</span>
                      <div>
                        <p className="text-[0.625rem] font-semibold text-primary uppercase tracking-wider mb-1">Ringkasan AI</p>
                        <p className="text-[0.8125rem] text-[#1A1D1E] leading-relaxed italic">{weeklyReport.ai_summary}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl shadow-card p-5 text-center">
                    <p className="text-[0.8125rem] text-[#6B7280] mb-3">Belum ada ringkasan AI</p>
                    <button
                      onClick={handleGenerateWeekly}
                      disabled={isGenerating}
                      className="px-4 py-2.5 bg-primary text-white text-[0.75rem] font-semibold rounded-xl disabled:opacity-50"
                    >
                      {isGenerating ? '⏳ Generating...' : '✨ Generate Laporan'}
                    </button>
                  </div>
                )
              )}

              {/* Share Button — Weekly */}
              {tab === 'weekly' && currentTxs.length > 0 && (
                <button
                  onClick={() => setShowShareModal(true)}
                  className="w-full flex items-center justify-center gap-2 py-3.5 bg-white border-2 border-primary text-primary font-semibold rounded-2xl text-[0.8125rem] hover:bg-primary-light transition-colors shadow-card"
                >
                  <Share2 size={16} />
                  📤 Bagikan Laporan
                </button>
              )}

              {/* Personal Spending Section — Monthly Tab */}
              {tab === 'monthly' && personalTxsThisMonth.length > 0 && (
                <div className="bg-white rounded-3xl shadow-card p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[0.8125rem] font-bold text-[#1A1D1E]">Pengeluaran Pribadi</h3>
                    {personalVsLastMonth !== 0 && (
                      <span className={`text-[0.6875rem] font-semibold ${personalVsLastMonth > 0 ? 'text-accent' : 'text-primary'}`}>
                        {personalVsLastMonth > 0 ? '↑' : '↓'} {Math.abs(personalVsLastMonth).toFixed(0)}% vs bulan lalu
                      </span>
                    )}
                  </div>

                  {/* Trend chart 3 bulan */}
                  {personalTrend.some((p) => p.amount > 0) && (
                    <ResponsiveContainer width="100%" height={80}>
                      <LineChart data={personalTrend}>
                        <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                        <Tooltip formatter={(value) => formatRupiah(Number(value))} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: '11px' }} />
                        <Line type="monotone" dataKey="amount" stroke="#FF6B6B" strokeWidth={2} dot={{ fill: '#FF6B6B', r: 4 }} name="Pribadi" />
                      </LineChart>
                    </ResponsiveContainer>
                  )}

                  {/* Breakdown table */}
                  <div className="space-y-1.5">
                    <p className="text-[0.625rem] text-[#9CA3AF] uppercase tracking-wider font-semibold">Detail bulan ini</p>
                    {personalTxsThisMonth.slice(0, 10).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between py-2 border-b border-surface-border last:border-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-[0.75rem] text-[#1A1D1E] truncate">{tx.note || 'Pengeluaran pribadi'}</p>
                          <p className="text-[0.625rem] text-[#9CA3AF]">
                            {new Date(tx.transaction_date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                          </p>
                        </div>
                        <span className="text-[0.75rem] font-bold text-accent" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatRupiah(Number(tx.amount))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Export Button (all tabs) */}
              <button
                onClick={handleExportPeriod}
                className="w-full flex items-center justify-center gap-2 py-3 border border-primary text-primary font-semibold rounded-2xl text-[0.8125rem] hover:bg-primary-light transition-colors"
              >
                <Download size={16} />
                Export CSV Periode Ini
              </button>
            </>
          )}
        </div>
      </div>

      {/* Share Modal */}
      <ShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        businessName={businessName}
        income={summary.income}
        expense={summary.expense}
        profit={summary.profit}
        healthStatus={healthStatus}
        insight={weeklyReport?.ai_summary || ''}
        periodLabel={tab === 'weekly' ? `Minggu ${selectedWeekIdx === 0 ? 'ini' : 'lalu'}` : selectedMonth}
      />
    </div>
  )
}
