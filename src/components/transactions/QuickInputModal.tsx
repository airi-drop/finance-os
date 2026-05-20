'use client'

import { useState, useEffect } from 'react'
import { Category, TransactionType } from '@/types'
import { createClient } from '@/lib/supabase'
import { formatRupiah } from '@/lib/utils'

interface QuickInputModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function QuickInputModal({ isOpen, onClose, onSuccess }: QuickInputModalProps) {
  const supabase = createClient()

  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState(0)
  const [amountDisplay, setAmountDisplay] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [note, setNote] = useState('')
  const [isPersonal, setIsPersonal] = useState(false)
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [categories, setCategories] = useState<Category[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  // Recurring state
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurFrequency, setRecurFrequency] = useState<'weekly' | 'monthly'>('monthly')
  const [recurDay, setRecurDay] = useState(1)

  // Load categories
  useEffect(() => {
    if (!isOpen) return

    async function loadCategories() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false })
        .order('name')

      setCategories(data || [])
    }

    loadCategories()
  }, [isOpen, supabase])

  // Reset form saat modal dibuka
  useEffect(() => {
    if (isOpen) {
      setType('expense')
      setAmount(0)
      setAmountDisplay('')
      setCategoryId('')
      setNote('')
      setIsPersonal(false)
      setTransactionDate(new Date().toISOString().split('T')[0])
      setError('')
      setIsRecurring(false)
      setRecurFrequency('monthly')
      setRecurDay(1)
    }
  }, [isOpen])

  // Reset category saat type berubah
  useEffect(() => {
    setCategoryId('')
    setIsPersonal(false)
  }, [type])

  const filteredCategories = categories.filter((c) => c.type === type)

  function handleAmountChange(value: string) {
    const raw = value.replace(/[^\d]/g, '')
    const num = parseInt(raw) || 0
    setAmount(num)
    if (num > 0) {
      setAmountDisplay(num.toLocaleString('id-ID'))
    } else {
      setAmountDisplay('')
    }
  }

  async function handleSave() {
    if (amount <= 0 || !categoryId) return

    setIsSaving(true)
    setError('')

    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          amount,
          category_id: categoryId,
          note: note.trim() || null,
          is_personal: isPersonal,
          transaction_date: transactionDate,
        }),
      })

      const json = await res.json()

      if (!json.success) {
        setError(json.error || 'Gagal menyimpan. Coba lagi ya.')
        return
      }

      // Jika recurring, simpan juga ke recurring_transactions
      if (isRecurring) {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          await supabase.from('recurring_transactions').insert({
            user_id: user.id,
            type,
            amount,
            category_id: categoryId,
            note: note.trim() || null,
            is_personal: isPersonal,
            frequency: recurFrequency,
            day_of_month: recurFrequency === 'monthly' ? recurDay : null,
            day_of_week: recurFrequency === 'weekly' ? recurDay : null,
          })
        }
      }

      onSuccess()
      onClose()
    } catch {
      setError('Koneksi bermasalah. Cek internet kamu ya.')
    } finally {
      setIsSaving(false)
    }
  }

  function getDateLabel(dateStr: string): string {
    const date = new Date(dateStr + 'T00:00:00')
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

    const formatted = `${date.getDate()} ${monthNames[date.getMonth()]}`

    if (date.getTime() === today.getTime()) {
      return `Hari ini, ${formatted}`
    }
    if (date.getTime() === yesterday.getTime()) {
      return `Kemarin, ${formatted}`
    }
    return `${dayNames[date.getDay()]}, ${formatted}`
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />

      {/* Bottom Sheet */}
      <div className="relative w-full max-w-[430px] bg-white rounded-t-3xl max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom duration-300">
        {/* Handle bar */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-12 h-1.5 bg-gray-200 rounded-full" />
        </div>

        <div className="px-5 pb-10 space-y-5">
          {/* Type Toggle */}
          <div className="flex gap-2 bg-surface-bg p-1.5 rounded-2xl">
            <button
              onClick={() => setType('income')}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all min-h-[44px] ${
                type === 'income'
                  ? 'bg-primary text-white shadow-md shadow-primary/20'
                  : 'text-[#9CA3AF]'
              }`}
            >
              💰 PEMASUKAN
            </button>
            <button
              onClick={() => setType('expense')}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all min-h-[44px] ${
                type === 'expense'
                  ? 'bg-accent text-white shadow-md shadow-accent/20'
                  : 'text-[#9CA3AF]'
              }`}
            >
              💸 PENGELUARAN
            </button>
          </div>

          {/* Amount Input */}
          <div className="text-center space-y-1 py-2">
            <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Berapa?</p>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl text-gray-300 font-bold">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={amountDisplay}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0"
                className="w-full text-center text-[48px] font-bold py-4 border-none outline-none bg-transparent placeholder:text-gray-200"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              />
            </div>
            {amount > 0 && (
              <p className="text-sm text-gray-400">{formatRupiah(amount)}</p>
            )}
          </div>

          {/* Category Grid */}
          <div>
            <p className="text-[10px] font-semibold text-[#6B7280] mb-2.5 uppercase tracking-wider">Kategori</p>
            <div className="grid grid-cols-4 gap-2">
              {filteredCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryId(cat.id)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl transition-all min-h-[44px] ${
                    categoryId === cat.id
                      ? 'bg-primary-light border-2 border-primary shadow-sm scale-95'
                      : 'bg-surface-bg border-2 border-transparent'
                  }`}
                >
                  <span className="text-xl">{cat.icon}</span>
                  <span className="text-[10px] text-gray-600 text-center leading-tight line-clamp-2">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Note Input */}
          <div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan... (opsional)"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-base focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-400 mt-1 ml-1">
              misal: beli ayam, bayar listrik
            </p>
          </div>

          {/* Personal Toggle — hanya untuk expense */}
          {type === 'expense' && (
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <div>
                <p className="text-sm font-medium text-gray-700">Pengeluaran pribadi?</p>
                <p className="text-xs text-gray-400">
                  Aktifkan jika ini bukan untuk keperluan usaha
                </p>
              </div>
              <button
                onClick={() => setIsPersonal(!isPersonal)}
                className={`relative w-12 h-7 rounded-full transition-colors min-h-[28px] ${
                  isPersonal ? 'bg-[#16a34a]' : 'bg-gray-300'
                }`}
              >
                <div
                  className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${
                    isPersonal ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          )}

          {/* Recurring Toggle */}
          <div className="bg-surface-bg rounded-2xl p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[0.8125rem] text-[#1A1D1E] font-medium">🔄 Jadikan transaksi berulang?</span>
              <button
                onClick={() => setIsRecurring(!isRecurring)}
                className={`w-10 h-6 rounded-full transition-colors ${isRecurring ? 'bg-primary' : 'bg-gray-300'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${isRecurring ? 'translate-x-4' : 'translate-x-0.5'}`} />
              </button>
            </div>

            {isRecurring && (
              <div className="space-y-2 pt-1">
                <div className="flex gap-2">
                  <button onClick={() => setRecurFrequency('monthly')} className={`flex-1 py-2 rounded-lg text-[0.6875rem] font-semibold ${recurFrequency === 'monthly' ? 'bg-primary text-white' : 'bg-white text-[#6B7280]'}`}>
                    Setiap bulan
                  </button>
                  <button onClick={() => setRecurFrequency('weekly')} className={`flex-1 py-2 rounded-lg text-[0.6875rem] font-semibold ${recurFrequency === 'weekly' ? 'bg-primary text-white' : 'bg-white text-[#6B7280]'}`}>
                    Setiap minggu
                  </button>
                </div>
                <select
                  value={recurDay}
                  onChange={(e) => setRecurDay(parseInt(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-[0.8125rem] bg-white"
                >
                  {recurFrequency === 'monthly'
                    ? Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>Tanggal {d}</option>
                      ))
                    : ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((name, i) => (
                        <option key={i} value={i}>{name}</option>
                      ))
                  }
                </select>
              </div>
            )}
          </div>

          {/* Date Picker */}
          <div>
            <p className="text-sm font-medium text-gray-700 mb-1">Tanggal</p>
            <div className="relative">
              <input
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-base focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-400 mt-1 ml-1">
                {getDateLabel(transactionDate)}
              </p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={amount <= 0 || !categoryId || isSaving}
            className="w-full py-4 bg-gradient-to-r from-primary to-primary-dark text-white font-bold rounded-2xl text-[15px] transition-all disabled:opacity-40 disabled:cursor-not-allowed min-h-[52px] shadow-lg shadow-primary/25"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan'}
          </button>
          {amount <= 0 && categoryId && (
            <p className="text-xs text-red-500 text-center">
              ↑ Scroll ke atas dan isi nominal dulu ya
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
