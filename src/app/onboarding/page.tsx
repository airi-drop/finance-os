'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Category, TransactionType, UserProfile } from '@/types'
import { formatRupiah, parseRupiah } from '@/lib/utils'

export default function OnboardingPage() {
  const router = useRouter()
  const supabase = createClient()

  const [step, setStep] = useState(1)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Form state untuk step 3
  const [txType, setTxType] = useState<TransactionType>('income')
  const [txAmount, setTxAmount] = useState('')
  const [txCategoryId, setTxCategoryId] = useState('')
  const [txNote, setTxNote] = useState('')

  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      const { data: categoriesData } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at')

      setProfile(profileData)
      setCategories(categoriesData || [])
      setIsLoading(false)
    }

    loadData()
  }, [router, supabase])

  async function handleSaveTransaction() {
    if (!txAmount || !txCategoryId) return

    setIsSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const amount = parseRupiah(txAmount)
    if (amount <= 0) {
      setIsSaving(false)
      return
    }

    // Cek apakah kategori yang dipilih adalah "Pribadi"
    const selectedCategory = categories.find((c) => c.id === txCategoryId)
    const isPersonal = selectedCategory?.name === 'Pribadi'

    await supabase.from('transactions').insert({
      user_id: user.id,
      type: txType,
      amount,
      category_id: txCategoryId,
      note: txNote || null,
      is_personal: isPersonal,
    })

    await completeOnboarding()
  }

  async function completeOnboarding() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase
      .from('user_profiles')
      .update({ onboarding_completed: true })
      .eq('id', user.id)

    router.push('/dashboard')
    router.refresh()
  }

  async function handleSkip() {
    setIsSaving(true)
    await completeOnboarding()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f9fafb] flex items-center justify-center">
        <div className="animate-pulse space-y-4 w-full max-w-[430px] p-6">
          <div className="h-8 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-full"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
        </div>
      </div>
    )
  }

  const filteredCategories = categories.filter((c) => c.type === txType)

  return (
    <div className="min-h-screen bg-[#f9fafb] flex items-center justify-center p-4">
      <div className="w-full max-w-[430px]">
        {/* Progress indicator */}
        <div className="flex gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step ? 'bg-[#16a34a]' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>

        {/* Step 1 — Welcome */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <div className="text-5xl">👋</div>
              <h1 className="text-2xl font-bold text-gray-900">
                Halo {profile?.name || 'teman'}! Selamat datang di Finance OS
              </h1>
              <p className="text-gray-600 text-base leading-relaxed">
                Mulai sekarang, kamu bisa pantau kondisi usaha{' '}
                <span className="font-semibold">{profile?.business_name || 'kamu'}</span>{' '}
                dengan lebih mudah.
              </p>
              <p className="text-sm text-gray-400">
                Langkah pertama yang paling penting: pisahkan uang usaha dari uang pribadi ya.
              </p>
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full py-3.5 bg-[#16a34a] hover:bg-green-700 text-white font-semibold rounded-xl text-base transition-colors min-h-[44px]"
            >
              Lanjut →
            </button>
          </div>
        )}

        {/* Step 2 — Kategori */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-gray-900">
                Ini kategori default buat kamu
              </h1>
              <p className="text-gray-500 text-sm">
                Kamu bisa tambah kategori sendiri nanti.
              </p>
            </div>

            {/* Income categories */}
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Pemasukan</h3>
              <div className="grid grid-cols-3 gap-2">
                {categories
                  .filter((c) => c.type === 'income')
                  .map((cat) => (
                    <div
                      key={cat.id}
                      className="flex flex-col items-center gap-1 p-3 bg-green-50 rounded-xl"
                    >
                      <span className="text-2xl">{cat.icon}</span>
                      <span className="text-xs text-gray-700 text-center leading-tight">
                        {cat.name}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Expense categories */}
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Pengeluaran</h3>
              <div className="grid grid-cols-4 gap-2">
                {categories
                  .filter((c) => c.type === 'expense')
                  .map((cat) => (
                    <div
                      key={cat.id}
                      className="flex flex-col items-center gap-1 p-3 bg-red-50 rounded-xl"
                    >
                      <span className="text-2xl">{cat.icon}</span>
                      <span className="text-xs text-gray-700 text-center leading-tight">
                        {cat.name}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            <button
              onClick={() => setStep(3)}
              className="w-full py-3.5 bg-[#16a34a] hover:bg-green-700 text-white font-semibold rounded-xl text-base transition-colors min-h-[44px]"
            >
              Oke, Mengerti →
            </button>
          </div>
        )}

        {/* Step 3 — First Transaction */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-gray-900">
                Yuk coba catat transaksi pertama!
              </h1>
              <p className="text-gray-500 text-sm">
                Gampang kok, cuma isi nominal dan pilih kategori.
              </p>
            </div>

            {/* Type toggle */}
            <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
              <button
                onClick={() => {
                  setTxType('income')
                  setTxCategoryId('')
                }}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                  txType === 'income'
                    ? 'bg-white text-green-700 shadow-sm'
                    : 'text-gray-500'
                }`}
              >
                💰 Pemasukan
              </button>
              <button
                onClick={() => {
                  setTxType('expense')
                  setTxCategoryId('')
                }}
                className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[44px] ${
                  txType === 'expense'
                    ? 'bg-white text-red-700 shadow-sm'
                    : 'text-gray-500'
                }`}
              >
                💸 Pengeluaran
              </button>
            </div>

            {/* Amount input */}
            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                Nominal
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-base">
                  Rp
                </span>
                <input
                  id="amount"
                  type="text"
                  inputMode="numeric"
                  value={txAmount}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^\d]/g, '')
                    if (raw) {
                      setTxAmount(formatRupiah(parseInt(raw)).replace('Rp ', ''))
                    } else {
                      setTxAmount('')
                    }
                  }}
                  placeholder="0"
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-300 text-base focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent font-semibold"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                />
              </div>
            </div>

            {/* Category selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Kategori
              </label>
              <div className="grid grid-cols-4 gap-2">
                {filteredCategories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setTxCategoryId(cat.id)}
                    className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-colors min-h-[44px] ${
                      txCategoryId === cat.id
                        ? 'bg-green-100 border-2 border-[#16a34a]'
                        : 'bg-gray-50 border-2 border-transparent'
                    }`}
                  >
                    <span className="text-xl">{cat.icon}</span>
                    <span className="text-[10px] text-gray-600 text-center leading-tight">
                      {cat.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Note (optional) */}
            <div>
              <label htmlFor="note" className="block text-sm font-medium text-gray-700 mb-1">
                Catatan <span className="text-gray-400">(opsional)</span>
              </label>
              <input
                id="note"
                type="text"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder="Contoh: Orderan Shopee 12 pcs hijab"
                className="w-full px-4 py-3 rounded-xl border border-gray-300 text-base focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <button
                onClick={handleSaveTransaction}
                disabled={isSaving || !txAmount || !txCategoryId}
                className="w-full py-3.5 bg-[#16a34a] hover:bg-green-700 text-white font-semibold rounded-xl text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan & Mulai →'}
              </button>
              <button
                onClick={handleSkip}
                disabled={isSaving}
                className="w-full py-2 text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                Lewati dulu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
