import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { generateInsights } from '@/lib/gemini'
import { InsightType } from '@/types'

interface GeneratedInsight {
  type: InsightType
  content: string
}

const COOLDOWN_HOURS = 12

export async function POST(request: Request) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Sesi kamu sudah habis. Login ulang dulu.' },
        { status: 401 }
      )
    }

    // Cek force parameter
    const url = new URL(request.url)
    const force = url.searchParams.get('force') === 'true'

    // Cek cooldown via last_insight_generated di user_profiles
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('last_insight_generated')
      .eq('id', user.id)
      .single()

    if (!force && profile?.last_insight_generated) {
      const lastTime = new Date(profile.last_insight_generated).getTime()
      const cooldownMs = COOLDOWN_HOURS * 60 * 60 * 1000
      if (Date.now() - lastTime < cooldownMs) {
        // Return existing insights instead of empty
        const { data: existingInsights } = await supabase
          .from('insights')
          .select('*')
          .eq('user_id', user.id)
          .order('generated_at', { ascending: false })
          .limit(3)

        return NextResponse.json({
          success: true,
          data: existingInsights || [],
          cached: true,
          message: 'Insight masih fresh.',
        })
      }
    }

    // Fetch transaksi 7 hari terakhir
    const now = new Date()
    const sevenDaysAgo = new Date(now)
    sevenDaysAgo.setDate(now.getDate() - 7)
    const fourteenDaysAgo = new Date(now)
    fourteenDaysAgo.setDate(now.getDate() - 14)

    const startStr = sevenDaysAgo.toISOString().split('T')[0]
    const endStr = now.toISOString().split('T')[0]
    const prevStartStr = fourteenDaysAgo.toISOString().split('T')[0]
    const prevEndStr = sevenDaysAgo.toISOString().split('T')[0]

    const { data: currentWeekTxs } = await supabase
      .from('transactions')
      .select('*, category:categories(name)')
      .eq('user_id', user.id)
      .gte('transaction_date', startStr)
      .lte('transaction_date', endStr)

    const { data: lastWeekTxs } = await supabase
      .from('transactions')
      .select('*, category:categories(name)')
      .eq('user_id', user.id)
      .gte('transaction_date', prevStartStr)
      .lt('transaction_date', prevEndStr)

    const txs = currentWeekTxs || []
    const prevTxs = lastWeekTxs || []

    // Kalau belum ada transaksi, return cache
    if (txs.length === 0) {
      const { data: cached } = await supabase
        .from('insights')
        .select('*')
        .eq('user_id', user.id)
        .order('generated_at', { ascending: false })
        .limit(3)

      return NextResponse.json({
        success: true,
        data: cached || [],
        cached: true,
        message: 'Belum ada transaksi minggu ini.',
      })
    }

    // Kalkulasi
    const totalIncome = txs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const totalBusinessExpense = txs.filter((t) => t.type === 'expense' && !t.is_personal).reduce((s, t) => s + Number(t.amount), 0)
    const totalAllExpense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    const personalSpending = txs.filter((t) => t.type === 'expense' && t.is_personal).reduce((s, t) => s + Number(t.amount), 0)
    const personalPct = totalAllExpense > 0 ? (personalSpending / totalAllExpense) * 100 : 0
    const profit = totalIncome - totalBusinessExpense
    const profitMargin = totalIncome > 0 ? (profit / totalIncome) * 100 : 0

    // Expense per kategori
    const expenseByCategory: Record<string, number> = {}
    txs.filter((t) => t.type === 'expense').forEach((t) => {
      const catData = t.category as { name: string } | { name: string }[] | null
      const catName = Array.isArray(catData) ? catData[0]?.name || 'Lainnya' : catData?.name || 'Lainnya'
      expenseByCategory[catName] = (expenseByCategory[catName] || 0) + Number(t.amount)
    })

    const topCategory = Object.entries(expenseByCategory).sort(([, a], [, b]) => b - a)[0]?.[0] || '-'

    // Perbandingan minggu lalu
    const prevIncome = prevTxs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const prevExpense = prevTxs.filter((t) => t.type === 'expense' && !t.is_personal).reduce((s, t) => s + Number(t.amount), 0)
    const incomeChange = prevIncome > 0 ? ((totalIncome - prevIncome) / prevIncome * 100).toFixed(0) : 'N/A'
    const expenseChange = prevExpense > 0 ? ((totalBusinessExpense - prevExpense) / prevExpense * 100).toFixed(0) : 'N/A'

    // Fetch business type
    const { data: userProfile } = await supabase
      .from('user_profiles')
      .select('business_type')
      .eq('id', user.id)
      .single()

    const financialData = {
      total_income_7d: totalIncome,
      total_expense_7d: totalBusinessExpense,
      personal_spending_amount: personalSpending,
      personal_spending_percentage: Math.round(personalPct),
      profit_7d: profit,
      profit_margin: Math.round(profitMargin),
      expense_per_kategori: expenseByCategory,
      top_expense_category: topCategory,
      income_vs_last_week: `${incomeChange}%`,
      expense_vs_last_week: `${expenseChange}%`,
      business_type: userProfile?.business_type || 'other',
      jumlah_transaksi: txs.length,
    }

    const prompt = `Kamu adalah financial advisor untuk pemilik UMKM Indonesia.
Tugasmu: analisis data keuangan dan berikan insight yang helpful.

DATA KEUANGAN USER (7 HARI TERAKHIR):
${JSON.stringify(financialData, null, 2)}

ATURAN KETAT:
- Maksimal 2 kalimat per insight
- Bahasa Indonesia casual, tidak formal, tidak menghakimi
- DILARANG pakai istilah: debit, kredit, ledger, jurnal, neraca
- Selalu sebut angka konkret dalam insight (gunakan format "Rp X.XXX.XXX")
- Tone: seperti teman bisnis yang lebih berpengalaman
- Harus actionable, bukan hanya observasi
- Pakai "kamu" bukan "Anda"

BUAT 2-3 insight dari jenis berikut (pilih yang paling relevan):
- cashflow: kondisi arus kas minggu ini
- profit: kondisi dan tren laba
- expense_warning: jika ada pengeluaran yang terlalu tinggi
- personal_spending: jika pengambilan uang pribadi > 20%
- category: tren atau anomali di kategori tertentu

FORMAT RESPONSE — hanya JSON array, tidak ada teks lain:
[{"type": "cashflow", "content": "..."},{"type": "expense_warning", "content": "..."}]`

    // Retry logic: coba 2x
    let responseText = ''
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        responseText = await generateInsights(prompt)
        break
      } catch (aiError) {
        console.error(`[AI_INSIGHTS] Attempt ${attempt + 1} failed:`, aiError)
        if (attempt === 0) {
          // Wait 3 seconds before retry
          await new Promise((resolve) => setTimeout(resolve, 3000))
        }
      }
    }

    // Jika AI gagal total, return cache
    if (!responseText) {
      console.error('[AI_INSIGHTS] All attempts failed, returning cache')
      const { data: cached } = await supabase
        .from('insights')
        .select('*')
        .eq('user_id', user.id)
        .order('generated_at', { ascending: false })
        .limit(3)

      return NextResponse.json({
        success: true,
        data: cached || [],
        cached: true,
        message: 'AI tidak tersedia, menampilkan data lama.',
      })
    }

    // Parse JSON
    let generatedInsights: GeneratedInsight[] = []
    try {
      const jsonMatch = responseText.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        generatedInsights = JSON.parse(jsonMatch[0])
      }
    } catch (parseError) {
      console.error('[AI_INSIGHTS] Parse failed:', responseText, parseError)
      const { data: cached } = await supabase
        .from('insights')
        .select('*')
        .eq('user_id', user.id)
        .order('generated_at', { ascending: false })
        .limit(3)

      return NextResponse.json({
        success: true,
        data: cached || [],
        cached: true,
        message: 'AI response tidak valid.',
      })
    }

    // Validasi
    const validTypes: InsightType[] = ['cashflow', 'profit', 'expense_warning', 'personal_spending', 'category']
    const validInsights = generatedInsights
      .filter((i) => validTypes.includes(i.type) && i.content && i.content.length > 10)
      .slice(0, 3)

    if (validInsights.length === 0) {
      const { data: cached } = await supabase
        .from('insights')
        .select('*')
        .eq('user_id', user.id)
        .order('generated_at', { ascending: false })
        .limit(3)

      return NextResponse.json({ success: true, data: cached || [], cached: true })
    }

    // Simpan ke database
    const insightsToInsert = validInsights.map((i) => ({
      user_id: user.id,
      insight_type: i.type,
      content: i.content,
      is_read: false,
    }))

    const { data: savedInsights, error: insertError } = await supabase
      .from('insights')
      .insert(insightsToInsert)
      .select()

    if (insertError) {
      console.error('[AI_INSIGHTS] Insert error:', insertError)
      throw insertError
    }

    // Update last_insight_generated
    await supabase
      .from('user_profiles')
      .update({ last_insight_generated: new Date().toISOString() })
      .eq('id', user.id)

    // Generate notification for new insight
    const firstInsight = savedInsights && savedInsights.length > 0 ? savedInsights[0] : null
    if (firstInsight) {
      await supabase.from('notifications').insert({
        user_id: user.id,
        type: 'insight_ready',
        title: 'Insight baru dari data usaha kamu 💡',
        message: firstInsight.content.substring(0, 100),
      })
    }

    return NextResponse.json({ success: true, data: savedInsights, cached: false })
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error'
    console.error('[AI_INSIGHTS]', errMsg)

    if (errMsg.includes('429') || errMsg.includes('quota') || errMsg.includes('Too Many Requests')) {
      return NextResponse.json(
        { success: false, error: 'Limit AI tercapai. Coba lagi nanti ya.', rateLimited: true },
        { status: 429 }
      )
    }

    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan. Coba lagi ya.' },
      { status: 500 }
    )
  }
}
