import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { generateInsights } from '@/lib/gemini'

export async function POST() {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Sesi kamu sudah habis. Login ulang dulu.' },
        { status: 401 }
      )
    }

    // Hitung range minggu lalu (Senin-Minggu yang sudah lewat)
    const now = new Date()
    const dayOfWeek = now.getDay()
    const diffToLastMonday = dayOfWeek === 0 ? 13 : dayOfWeek + 6

    const lastMonday = new Date(now)
    lastMonday.setDate(now.getDate() - diffToLastMonday)
    lastMonday.setHours(0, 0, 0, 0)

    const lastSunday = new Date(lastMonday)
    lastSunday.setDate(lastMonday.getDate() + 6)
    lastSunday.setHours(23, 59, 59, 999)

    const weekStartStr = lastMonday.toISOString().split('T')[0]
    const weekEndStr = lastSunday.toISOString().split('T')[0]

    // Cek apakah report untuk minggu ini sudah ada
    const { data: existingReport } = await supabase
      .from('weekly_reports')
      .select('id')
      .eq('user_id', user.id)
      .eq('week_start', weekStartStr)
      .single()

    if (existingReport) {
      return NextResponse.json({
        success: true,
        data: existingReport,
        message: 'Report minggu ini sudah ada.',
      })
    }

    // Fetch transaksi minggu lalu
    const { data: weekTxs } = await supabase
      .from('transactions')
      .select('*, category:categories(name)')
      .eq('user_id', user.id)
      .gte('transaction_date', weekStartStr)
      .lte('transaction_date', weekEndStr)

    const txs = weekTxs || []

    if (txs.length === 0) {
      return NextResponse.json({
        success: true,
        data: null,
        message: 'Tidak ada transaksi minggu lalu.',
      })
    }

    // Kalkulasi
    const totalIncome = txs
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const totalExpense = txs
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const totalBusinessExpense = txs
      .filter((t) => t.type === 'expense' && !t.is_personal)
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const personalSpending = txs
      .filter((t) => t.type === 'expense' && t.is_personal)
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const profit = totalIncome - totalBusinessExpense
    const personalPct = totalExpense > 0
      ? (personalSpending / totalExpense) * 100
      : 0

    // Top expense category
    const expenseByCategory: Record<string, number> = {}
    txs
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const catName = t.category?.name || 'Lainnya'
        expenseByCategory[catName] = (expenseByCategory[catName] || 0) + Number(t.amount)
      })

    const topCategory = Object.entries(expenseByCategory)
      .sort(([, a], [, b]) => b - a)[0]?.[0] || '-'

    // Generate AI summary
    let aiSummary = ''
    try {
      const prompt = `Kamu adalah konsultan keuangan UMKM Indonesia yang friendly.
Buat ringkasan mingguan dalam 2-3 kalimat.

Data minggu ini:
- Pemasukan: Rp ${totalIncome.toLocaleString('id-ID')}
- Pengeluaran bisnis: Rp ${totalBusinessExpense.toLocaleString('id-ID')}
- Pengeluaran pribadi: Rp ${personalSpending.toLocaleString('id-ID')}
- Profit: Rp ${profit.toLocaleString('id-ID')}
- Kategori pengeluaran terbesar: ${topCategory}
- Jumlah transaksi: ${txs.length}

Aturan:
- Bahasa Indonesia casual, pakai "kamu"
- Sebut angka konkret
- Actionable
- Jangan pakai istilah akuntansi (debit, kredit, ledger, dll)
- Maksimal 3 kalimat`

      aiSummary = await generateInsights(prompt)
    } catch (aiError) {
      console.error('[WEEKLY_SUMMARY] AI error:', aiError)
      aiSummary = `Minggu ini pemasukan Rp ${totalIncome.toLocaleString('id-ID')} dan pengeluaran Rp ${totalExpense.toLocaleString('id-ID')}.`
    }

    // Simpan report
    const { data: report, error: insertError } = await supabase
      .from('weekly_reports')
      .insert({
        user_id: user.id,
        week_start: weekStartStr,
        total_income: totalIncome,
        total_expense: totalExpense,
        profit,
        personal_spending_percentage: Math.round(personalPct),
        top_category: topCategory,
        ai_summary: aiSummary,
      })
      .select()
      .single()

    if (insertError) throw insertError

    return NextResponse.json({ success: true, data: report })
  } catch (error) {
    console.error('[WEEKLY_SUMMARY]', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan. Coba lagi ya.' },
      { status: 500 }
    )
  }
}
