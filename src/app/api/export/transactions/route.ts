import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Sesi kamu sudah habis. Login ulang dulu.' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const month = searchParams.get('month') // format: YYYY-MM or 'all'

    // Fetch profile for filename
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('business_name')
      .eq('id', user.id)
      .single()

    const businessName = (profile?.business_name || 'usaha')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')

    // Build query
    let query = supabase
      .from('transactions')
      .select('*, category:categories(name)')
      .eq('user_id', user.id)
      .order('transaction_date', { ascending: false })

    if (month && month !== 'all') {
      query = query
        .gte('transaction_date', `${month}-01`)
        .lte('transaction_date', `${month}-31`)
    }

    const { data: txs, error } = await query

    if (error) throw error
    if (!txs || txs.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada transaksi untuk periode ini.' },
        { status: 404 }
      )
    }

    // Generate CSV
    const header = 'Tanggal,Tipe,Kategori,Nominal,Catatan,Pribadi/Usaha'
    const rows = txs.map((tx) => {
      const date = new Date(tx.transaction_date + 'T00:00:00')
      const dd = String(date.getDate()).padStart(2, '0')
      const mm = String(date.getMonth() + 1).padStart(2, '0')
      const yyyy = date.getFullYear()
      const formattedDate = `${dd}/${mm}/${yyyy}`

      const tipe = tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'
      const kategori = tx.category?.name || '-'
      const nominal = tx.amount
      const catatan = `"${(tx.note || '').replace(/"/g, '""')}"`
      const pribadi = tx.is_personal ? 'Pribadi' : 'Usaha'

      return `${formattedDate},${tipe},${kategori},${nominal},${catatan},${pribadi}`
    })

    const csv = '\uFEFF' + [header, ...rows].join('\n') // BOM for Excel UTF-8

    // Filename
    const monthLabel = month && month !== 'all' ? month : 'semua'
    const filename = `transaksi-${businessName}-${monthLabel}.csv`

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error('[EXPORT_TRANSACTIONS]', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan. Coba lagi ya.' },
      { status: 500 }
    )
  }
}
