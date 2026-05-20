import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { categorizeTransaction } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  try {
    // Cek auth
    const supabase = createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Sesi kamu sudah habis. Login ulang dulu.' },
        { status: 401 }
      )
    }

    // Validasi input
    const body = await request.json()
    const { note, type } = body

    if (!note || typeof note !== 'string' || note.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Catatan tidak boleh kosong.' },
        { status: 400 }
      )
    }

    if (!type || !['income', 'expense'].includes(type)) {
      return NextResponse.json(
        { success: false, error: 'Tipe transaksi tidak valid.' },
        { status: 400 }
      )
    }

    // Panggil Gemini untuk kategorisasi
    const category = await categorizeTransaction(note.trim(), type)

    return NextResponse.json({ success: true, data: { category } })
  } catch (error) {
    console.error('[AI_CATEGORIZE]', error)
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan. Coba lagi ya.' },
      { status: 500 }
    )
  }
}
