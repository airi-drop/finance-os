import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function POST() {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Sesi kamu sudah habis.' },
        { status: 401 }
      )
    }

    const today = new Date()
    const todayStr = today.toISOString().split('T')[0]
    const dayOfWeek = today.getDay() // 0=Minggu, 1=Senin, dst
    const dayOfMonth = today.getDate()

    // Fetch semua recurring yang aktif milik user
    const { data: recurrings } = await supabase
      .from('recurring_transactions')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)

    if (!recurrings || recurrings.length === 0) {
      return NextResponse.json({ success: true, data: [], message: 'Tidak ada recurring aktif.' })
    }

    const generated: string[] = []

    for (const rec of recurrings) {
      // Skip jika sudah di-generate hari ini
      if (rec.last_generated === todayStr) continue

      let shouldGenerate = false

      if (rec.frequency === 'weekly' && rec.day_of_week === dayOfWeek) {
        shouldGenerate = true
      } else if (rec.frequency === 'monthly' && rec.day_of_month === dayOfMonth) {
        shouldGenerate = true
      }

      if (!shouldGenerate) continue

      // Insert transaksi baru
      const { error: insertError } = await supabase.from('transactions').insert({
        user_id: user.id,
        type: rec.type,
        amount: rec.amount,
        category_id: rec.category_id,
        note: rec.note ? `${rec.note} (otomatis)` : '(transaksi berulang)',
        is_personal: rec.is_personal,
        transaction_date: todayStr,
      })

      if (!insertError) {
        // Update last_generated
        await supabase
          .from('recurring_transactions')
          .update({ last_generated: todayStr })
          .eq('id', rec.id)

        generated.push(rec.id)
      }
    }

    return NextResponse.json({
      success: true,
      data: { generated_count: generated.length },
    })
  } catch (error) {
    console.error('[RECURRING_GENERATE]', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan.' },
      { status: 500 }
    )
  }
}
