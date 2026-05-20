import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function GET() {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Sesi kamu sudah habis. Login ulang dulu.' },
        { status: 401 }
      )
    }

    // Fetch profile
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('business_name')
      .eq('id', user.id)
      .single()

    const businessName = (profile?.business_name || 'usaha')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')

    // Fetch all transactions
    const { data: txs, error } = await supabase
      .from('transactions')
      .select('type, amount, is_personal, transaction_date, category:categories(name)')
      .eq('user_id', user.id)
      .order('transaction_date', { ascending: true })

    if (error) throw error
    if (!txs || txs.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada data untuk di-export.' },
        { status: 404 }
      )
    }

    // Group by month
    const monthly: Record<string, {
      income: number
      expense: number
      personal: number
      categories: Record<string, number>
    }> = {}

    txs.forEach((tx) => {
      const month = tx.transaction_date.substring(0, 7)
      if (!monthly[month]) monthly[month] = { income: 0, expense: 0, personal: 0, categories: {} }

      if (tx.type === 'income') {
        monthly[month].income += Number(tx.amount)
      } else {
        if (tx.is_personal) {
          monthly[month].personal += Number(tx.amount)
        } else {
          monthly[month].expense += Number(tx.amount)
        }
        // Track categories — category can be object or array from Supabase join
        const catData = tx.category as { name: string } | { name: string }[] | null
        const catName = Array.isArray(catData) ? catData[0]?.name || 'Lainnya' : catData?.name || 'Lainnya'
        monthly[month].categories[catName] = (monthly[month].categories[catName] || 0) + Number(tx.amount)
      }
    })

    // Generate CSV
    const header = 'Bulan,Total Pemasukan,Total Pengeluaran,Estimasi Profit,Margin %,Pengeluaran Pribadi,Kategori Terbesar,Status Bisnis'
    const rows = Object.entries(monthly).map(([month, data]) => {
      const profit = data.income - data.expense
      const margin = data.income > 0 ? ((profit / data.income) * 100).toFixed(1) : '0'

      // Top category
      const topCat = Object.entries(data.categories)
        .sort(([, a], [, b]) => b - a)[0]?.[0] || '-'

      // Status
      const marginNum = parseFloat(margin)
      const status = marginNum > 20 ? 'Sehat' : marginNum >= 0 ? 'Perlu Perhatian' : 'Kritis'

      return `${month},${data.income},${data.expense},${profit},${margin}%,${data.personal},${topCat},${status}`
    })

    const csv = '\uFEFF' + [header, ...rows].join('\n')
    const filename = `laporan-bulanan-${businessName}.csv`

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error('[EXPORT_MONTHLY]', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan. Coba lagi ya.' },
      { status: 500 }
    )
  }
}
