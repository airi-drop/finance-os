'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { Transaction, Insight, HealthStatus } from '@/types'
import { getWeekRange, calculateHealthStatus } from '@/lib/utils'

import Navbar from '@/components/shared/Navbar'
import HealthStatusCard from '@/components/dashboard/HealthStatusCard'
import SummaryCards from '@/components/dashboard/SummaryCards'
import CashflowChart from '@/components/dashboard/CashflowChart'
import PersonalSpendingCard from '@/components/dashboard/PersonalSpendingCard'
import InsightCard from '@/components/dashboard/InsightCard'
import TransactionList from '@/components/transactions/TransactionList'
import QuickInputModal from '@/components/transactions/QuickInputModal'

type Period = 'week' | 'month'

export default function DashboardPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [period, setPeriod] = useState<Period>('week')

  // Profile
  const [userName, setUserName] = useState('')
  const [businessName, setBusinessName] = useState('')

  // Data
  const [income, setIncome] = useState(0)
  const [businessExpense, setBusinessExpense] = useState(0)
  const [profit, setProfit] = useState(0)
  const [profitMargin, setProfitMargin] = useState(0)
  const [healthStatus, setHealthStatus] = useState<HealthStatus>('sehat')
  const [personalAmount, setPersonalAmount] = useState(0)
  const [totalAllExpenseAmount, setTotalAllExpenseAmount] = useState(0)
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([])
  const [insights, setInsights] = useState<Insight[]>([])
  const [chartData, setChartData] = useState<Array<{ date: string; income: number; expense: number }>>([])
  const [hasTransactions, setHasTransactions] = useState(true)
  const [insightStatus, setInsightStatus] = useState<'idle' | 'loading' | 'error'>('idle')

  const hasFetched = useRef(false)

  function getDateRange(p: Period): { startStr: string; endStr: string } {
    if (p === 'week') {
      const { start, end } = getWeekRange()
      return {
        startStr: start.toISOString().split('T')[0],
        endStr: end.toISOString().split('T')[0],
      }
    }
    // Bulan ini
    const now = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    return {
      startStr: start.toISOString().split('T')[0],
      endStr: end.toISOString().split('T')[0],
    }
  }

  async function loadDashboardData(p: Period = period) {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setIsLoading(false)
        return
      }

      // Profile
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('name, business_name')
        .eq('id', user.id)
        .single()

      if (profile) {
        setUserName(profile.name)
        setBusinessName(profile.business_name)
      }

      const { startStr, endStr } = getDateRange(p)

      // Transaksi periode ini
      const { data: periodTxs } = await supabase
        .from('transactions')
        .select('*, category:categories(*)')
        .eq('user_id', user.id)
        .gte('transaction_date', startStr)
        .lte('transaction_date', endStr)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })

      const txs = periodTxs || []

      // Cek apakah user punya transaksi sama sekali
      if (txs.length === 0) {
        const { count } = await supabase
          .from('transactions')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)

        setHasTransactions((count || 0) > 0)
      } else {
        setHasTransactions(true)
      }

      // Hitung summary
      const totalIncome = txs
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount), 0)

      const totalBusinessExpense = txs
        .filter((t) => t.type === 'expense' && !t.is_personal)
        .reduce((sum, t) => sum + Number(t.amount), 0)

      const totalAllExpense = txs
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0)

      const totalPersonalExpense = txs
        .filter((t) => t.type === 'expense' && t.is_personal)
        .reduce((sum, t) => sum + Number(t.amount), 0)

      const calcProfit = totalIncome - totalBusinessExpense
      const calcMargin = totalIncome > 0 ? (calcProfit / totalIncome) * 100 : 0

      setIncome(totalIncome)
      setBusinessExpense(totalBusinessExpense)
      setProfit(calcProfit)
      setProfitMargin(calcMargin)
      setHealthStatus(calculateHealthStatus(totalIncome, totalBusinessExpense))
      setPersonalAmount(totalPersonalExpense)
      setTotalAllExpenseAmount(totalAllExpense)

      // Chart data — 7 hari terakhir
      const chartDays: Record<string, { income: number; expense: number }> = {}
      for (let i = 6; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const dateStr = d.toISOString().split('T')[0]
        chartDays[dateStr] = { income: 0, expense: 0 }
      }

      txs.forEach((tx) => {
        const date = tx.transaction_date
        if (chartDays[date]) {
          if (tx.type === 'income') {
            chartDays[date].income += Number(tx.amount)
          } else {
            chartDays[date].expense += Number(tx.amount)
          }
        }
      })

      setChartData(
        Object.entries(chartDays).map(([date, values]) => ({
          date,
          income: values.income,
          expense: values.expense,
        }))
      )

      // 5 transaksi terbaru
      const { data: recentTxs } = await supabase
        .from('transactions')
        .select('*, category:categories(*)')
        .eq('user_id', user.id)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(5)

      setRecentTransactions(recentTxs || [])

      // 2 insight terbaru
      const { data: insightData } = await supabase
        .from('insights')
        .select('*')
        .eq('user_id', user.id)
        .order('generated_at', { ascending: false })
        .limit(2)

      setInsights(insightData || [])
    } catch (error) {
      console.error('[Dashboard] loadDashboardData error:', error)
    } finally {
      // SELALU set loading false, bahkan kalau ada error
      setIsLoading(false)
    }
  }

  // Auto-trigger insights di background dengan delay 2 detik
  async function autoTriggerInsights() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profileData } = await supabase
      .from('user_profiles')
      .select('last_insight_generated')
      .eq('id', user.id)
      .single()

    const lastGenerated = profileData?.last_insight_generated
    const twelveHoursMs = 12 * 60 * 60 * 1000

    // Skip jika masih fresh
    if (lastGenerated && (Date.now() - new Date(lastGenerated).getTime()) < twelveHoursMs) {
      return
    }

    setInsightStatus('loading')
    try {
      const res = await fetch('/api/ai/insights', { method: 'POST' })
      const json = await res.json()

      if (json.success && json.data && json.data.length > 0) {
        setInsights(json.data.slice(0, 2))
      }
      setInsightStatus('idle')
    } catch {
      setInsightStatus('error')
    }
  }

  async function handleRefreshInsights() {
    setInsightStatus('loading')
    try {
      const res = await fetch('/api/ai/insights?force=true', { method: 'POST' })
      const json = await res.json()

      if (json.success && json.data && json.data.length > 0) {
        setInsights(json.data.slice(0, 2))
      }
      setInsightStatus('idle')
    } catch {
      setInsightStatus('error')
    }
  }

  async function triggerRecurring() {
    try {
      await fetch('/api/recurring/generate', { method: 'POST' })
    } catch {
      // Silent — recurring generation failure is not critical
    }
  }

  useEffect(() => {
    if (!hasFetched.current) {
      hasFetched.current = true
      loadDashboardData()

      // Auto-trigger insights setelah 2 detik (non-blocking)
      const timer = setTimeout(() => autoTriggerInsights(), 2000)

      // Auto-generate recurring transactions (1x per hari)
      triggerRecurring()

      return () => clearTimeout(timer)
    }
  }, [])

  function handlePeriodChange(p: Period) {
    setPeriod(p)
    setIsLoading(true)
    loadDashboardData(p)
  }

  async function handleDeleteTransaction(id: string): Promise<boolean> {
    const supabase = createClient()
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)

    if (!error) {
      setRecentTransactions((prev) => prev.filter((t) => t.id !== id))
      loadDashboardData(period)
      return true
    }
    return false
  }

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f9fafb] pb-24">
        <div className="max-w-[430px] mx-auto">
          <div className="animate-pulse px-5 pt-6 space-y-4">
            <div className="h-5 bg-gray-200 rounded w-2/3" />
            <div className="h-3 bg-gray-200 rounded w-1/3" />
            <div className="h-24 bg-gray-200 rounded-2xl" />
            <div className="flex gap-3">
              <div className="h-20 bg-gray-200 rounded-2xl flex-1" />
              <div className="h-20 bg-gray-200 rounded-2xl flex-1" />
              <div className="h-20 bg-gray-200 rounded-2xl flex-1" />
            </div>
            <div className="h-44 bg-gray-200 rounded-2xl" />
            <div className="h-14 bg-gray-200 rounded-2xl" />
            <div className="h-14 bg-gray-200 rounded-2xl" />
            <div className="h-14 bg-gray-200 rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  // Empty state — belum ada transaksi sama sekali
  if (!hasTransactions) {
    return (
      <div className="min-h-screen bg-[#f9fafb] pb-24">
        <div className="max-w-[430px] mx-auto">
          <Navbar name={userName} businessName={businessName} />

          <div className="px-4 flex flex-col items-center justify-center min-h-[60vh] text-center">
            <span className="text-6xl mb-4">📝</span>
            <h2 className="text-lg font-bold text-gray-800 mb-2">
              Belum ada transaksi nih.
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              Yuk catat yang pertama! 👆
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-3 bg-[#16a34a] hover:bg-green-700 text-white font-semibold rounded-xl text-base transition-colors min-h-[44px]"
            >
              Catat Sekarang
            </button>
          </div>
        </div>

        {/* FAB */}
        <button
          onClick={() => setIsModalOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 bg-[#16a34a] hover:bg-green-700 text-white rounded-full shadow-lg flex items-center justify-center text-2xl transition-transform active:scale-90 z-40"
          aria-label="Catat transaksi baru"
        >
          +
        </button>

        <QuickInputModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => loadDashboardData(period)}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-bg pb-24">
      <div className="max-w-[430px] mx-auto">
        {/* 1. Header / Navbar */}
        <Navbar name={userName} businessName={businessName} />

        {/* 2. Health Status (overlaps header) */}
        <HealthStatusCard status={healthStatus} profitMargin={profitMargin} profit={profit} />

        <div className="mt-5 space-y-5">
          {/* 3. Period Selector */}
          <div className="mx-4 flex gap-1 bg-white rounded-2xl p-1.5 shadow-card">
            <button
              onClick={() => handlePeriodChange('week')}
              className={`flex-1 py-2.5 rounded-xl text-[12px] font-semibold transition-all min-h-[36px] ${
                period === 'week'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-[#6B7280]'
              }`}
            >
              Minggu Ini
            </button>
            <button
              onClick={() => handlePeriodChange('month')}
              className={`flex-1 py-2.5 rounded-xl text-[12px] font-semibold transition-all min-h-[36px] ${
                period === 'month'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-[#6B7280]'
              }`}
            >
              Bulan Ini
            </button>
          </div>

          {/* 4. Summary Cards */}
          <SummaryCards
            income={income}
            expense={businessExpense}
            profit={profit}
          />

          {/* 5. Chart */}
          <CashflowChart data={chartData} />

          {/* 6. Personal Spending */}
          <div className="px-4">
            <PersonalSpendingCard
              personalAmount={personalAmount}
              totalExpense={totalAllExpenseAmount}
              period={period === 'week' ? 'Minggu ini' : 'Bulan ini'}
            />
          </div>

          {/* 7. AI Insights */}
          <div className="px-4">
            <InsightCard insights={insights} onRefresh={handleRefreshInsights} status={insightStatus} />
          </div>

          {/* 8. Transaksi Terakhir */}
          <div className="px-4">
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-[13px] font-bold text-[#1A1D1E]">Transaksi Hari Ini</h3>
              <a href="/transactions" className="text-[11px] text-primary font-semibold">
                Lihat semua →
              </a>
            </div>
            <TransactionList
              transactions={recentTransactions}
              onDelete={handleDeleteTransaction}
            />
          </div>
        </div>
      </div>

      {/* 9. FAB */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-20 right-5 w-14 h-14 bg-gradient-to-br from-primary to-primary-dark text-white rounded-full shadow-[0_4px_20px_rgba(0,196,140,0.4)] flex items-center justify-center text-2xl transition-transform active:scale-90 z-40"
        aria-label="Catat transaksi baru"
      >
        +
      </button>

      {/* Quick Input Modal */}
      <QuickInputModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => loadDashboardData(period)}
      />
    </div>
  )
}
