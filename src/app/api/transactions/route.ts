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

    // Ambil query params untuk filter tanggal
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = parseInt(searchParams.get('limit') || '50')

    let query = supabase
      .from('transactions')
      .select('*, category:categories(*)')
      .eq('user_id', user.id)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(limit)

    if (startDate) {
      query = query.gte('transaction_date', startDate)
    }
    if (endDate) {
      query = query.lte('transaction_date', endDate)
    }

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('[GET_TRANSACTIONS]', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan. Coba lagi ya.' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Sesi kamu sudah habis. Login ulang dulu.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { type, amount, category_id, note, is_personal, transaction_date } = body

    // Validasi input
    if (!type || !['income', 'expense'].includes(type)) {
      return NextResponse.json(
        { success: false, error: 'Tipe transaksi harus income atau expense.' },
        { status: 400 }
      )
    }

    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Nominal harus lebih dari 0.' },
        { status: 400 }
      )
    }

    if (!category_id) {
      return NextResponse.json(
        { success: false, error: 'Kategori harus dipilih.' },
        { status: 400 }
      )
    }

    // Insert transaksi
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        type,
        amount,
        category_id,
        note: note || null,
        is_personal: is_personal || false,
        transaction_date: transaction_date || new Date().toISOString().split('T')[0],
      })
      .select('*, category:categories(*)')
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('[POST_TRANSACTION]', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan. Coba lagi ya.' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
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
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID transaksi diperlukan.' },
        { status: 400 }
      )
    }

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error

    return NextResponse.json({ success: true, data: { id } })
  } catch (error) {
    console.error('[DELETE_TRANSACTION]', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan. Coba lagi ya.' },
      { status: 500 }
    )
  }
}
