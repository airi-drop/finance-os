import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

// GET — fetch notifications
export async function GET() {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20)

    return NextResponse.json({ success: true, data: data || [] })
  } catch (error) {
    console.error('[NOTIFICATIONS_GET]', error)
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan.' }, { status: 500 })
  }
}

// POST — generate notifications based on checks
export async function POST() {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const now = new Date()
    const todayStr = now.toISOString().split('T')[0]
    const generated: string[] = []

    // Check 1: Daily Reminder (after 18:00, no transactions today)
    if (now.getHours() >= 18) {
      const { count } = await supabase
        .from('transactions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('transaction_date', todayStr)

      if ((count || 0) === 0) {
        // Check if we already sent this today
        const { count: existingCount } = await supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('type', 'daily_reminder')
          .gte('created_at', `${todayStr}T00:00:00`)

        if ((existingCount || 0) === 0) {
          await supabase.from('notifications').insert({
            user_id: user.id,
            type: 'daily_reminder',
            title: 'Jangan lupa catat transaksi hari ini 📝',
            message: 'Pencatatan rutin bikin insight kamu makin akurat.',
          })
          generated.push('daily_reminder')
        }
      }
    }

    // Check 2: Spending Warning (personal > 25% this week)
    const dayOfWeek = now.getDay()
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    const monday = new Date(now)
    monday.setDate(now.getDate() - diffToMonday)
    const mondayStr = monday.toISOString().split('T')[0]

    const { data: weekTxs } = await supabase
      .from('transactions')
      .select('type, amount, is_personal')
      .eq('user_id', user.id)
      .gte('transaction_date', mondayStr)
      .lte('transaction_date', todayStr)

    if (weekTxs && weekTxs.length > 0) {
      const totalExpense = weekTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
      const personalExpense = weekTxs.filter((t) => t.type === 'expense' && t.is_personal).reduce((s, t) => s + Number(t.amount), 0)
      const pct = totalExpense > 0 ? (personalExpense / totalExpense) * 100 : 0

      if (pct > 25) {
        // Check if already notified this week
        const { count: existingCount } = await supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('type', 'spending_warning')
          .gte('created_at', `${mondayStr}T00:00:00`)

        if ((existingCount || 0) === 0) {
          await supabase.from('notifications').insert({
            user_id: user.id,
            type: 'spending_warning',
            title: 'Pengeluaran pribadi mulai tinggi ⚠️',
            message: `Uang pribadi sudah ${pct.toFixed(0)}% dari kas usaha minggu ini.`,
          })
          generated.push('spending_warning')
        }
      }
    }

    // Check 3: Weekly Report Ready (Monday)
    if (dayOfWeek === 1) {
      const lastMonday = new Date(monday)
      lastMonday.setDate(lastMonday.getDate() - 7)
      const lastMondayStr = lastMonday.toISOString().split('T')[0]

      const { data: report } = await supabase
        .from('weekly_reports')
        .select('id')
        .eq('user_id', user.id)
        .eq('week_start', lastMondayStr)
        .single()

      if (report) {
        const { count: existingCount } = await supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('type', 'weekly_ready')
          .gte('created_at', `${todayStr}T00:00:00`)

        if ((existingCount || 0) === 0) {
          await supabase.from('notifications').insert({
            user_id: user.id,
            type: 'weekly_ready',
            title: 'Laporan minggu lalu sudah siap 📊',
            message: 'Lihat ringkasan performa bisnis kamu minggu lalu.',
          })
          generated.push('weekly_ready')
        }
      }
    }

    return NextResponse.json({ success: true, data: { generated } })
  } catch (error) {
    console.error('[NOTIFICATIONS_POST]', error)
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan.' }, { status: 500 })
  }
}

// PATCH — mark as read
export async function PATCH(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { id, markAll } = body

    if (markAll) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
    } else if (id) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq('user_id', user.id)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[NOTIFICATIONS_PATCH]', error)
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan.' }, { status: 500 })
  }
}
