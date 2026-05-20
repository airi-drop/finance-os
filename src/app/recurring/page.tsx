'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { Category } from '@/types'
import { formatRupiah } from '@/lib/utils'
import PageHeader from '@/components/shared/PageHeader'
import { Trash2, Plus } from 'lucide-react'

interface RecurringTransaction {
  id: string
  type: 'income' | 'expense'
  amount: number
  category_id: string
  category?: Category
  note: string | null
  is_personal: boolean
  frequency: 'weekly' | 'monthly'
  day_of_month: number | null
  day_of_week: number | null
  is_active: boolean
  last_generated: string | null
}

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

export default function RecurringPage() {
  const supabase = createClient()
  const hasFetched = useRef(false)

  const [recurrings, setRecurrings] = useState<RecurringTransaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  // Add form
  const [showForm, setShowForm] = useState(false)
  const [formType, setFormType] = useState<'income' | 'expense'>('expense')
  const [formAmount, setFormAmount] = useState('')
  const [formCategoryId, setFormCategoryId] = useState('')
  const [formNote, setFormNote] = useState('')
  const [formFrequency, setFormFrequency] = useState<'weekly' | 'monthly'>('monthly')
  const [formDayOfMonth, setFormDayOfMonth] = useState(1)
  const [formDayOfWeek, setFormDayOfWeek] = useState(1)
  const [formIsPersonal, setFormIsPersonal] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true
    loadData()
  }, [])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setIsLoading(false); return }

    const [{ data: recs }, { data: cats }] = await Promise.all([
      supabase
        .from('recurring_transactions')
        .select('*, category:categories(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('categories')
        .select('*')
        .eq('user_id', user.id)
        .order('name'),
    ])

    setRecurrings(recs || [])
    setCategories(cats || [])
    setIsLoading(false)
  }

  async function handleToggleActive(id: string, currentActive: boolean) {
    await supabase
      .from('recurring_transactions')
      .update({ is_active: !currentActive })
      .eq('id', id)

    setRecurrings((prev) =>
      prev.map((r) => r.id === id ? { ...r, is_active: !currentActive } : r)
    )
  }

  async function handleDelete(id: string) {
    await supabase.from('recurring_transactions').delete().eq('id', id)
    setRecurrings((prev) => prev.filter((r) => r.id !== id))
    setDeleteConfirmId(null)
  }

  async function handleAdd() {
    const amount = parseInt(formAmount.replace(/[^\d]/g, '')) || 0
    if (amount <= 0 || !formCategoryId) return

    setIsSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setIsSaving(false); return }

    await supabase.from('recurring_transactions').insert({
      user_id: user.id,
      type: formType,
      amount,
      category_id: formCategoryId,
      note: formNote.trim() || null,
      is_personal: formIsPersonal,
      frequency: formFrequency,
      day_of_month: formFrequency === 'monthly' ? formDayOfMonth : null,
      day_of_week: formFrequency === 'weekly' ? formDayOfWeek : null,
    })

    setShowForm(false)
    setFormAmount('')
    setFormNote('')
    setFormCategoryId('')
    setIsSaving(false)
    loadData()
  }

  const filteredCats = categories.filter((c) => c.type === formType)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-bg pb-24">
        <div className="max-w-[430px] mx-auto">
          <PageHeader title="Transaksi Berulang" subtitle="Pengeluaran rutin otomatis" />
          <div className="px-4 pt-4 animate-pulse space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-gray-200 rounded-3xl" />)}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-bg pb-24">
      <div className="max-w-[430px] mx-auto">
        <PageHeader title="Transaksi Berulang" subtitle="Pengeluaran rutin otomatis" />

        <div className="px-4 pt-4 space-y-4">
          {/* Add button */}
          <button
            onClick={() => setShowForm(!showForm)}
            className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-primary/40 text-primary font-semibold rounded-2xl text-[0.8125rem] hover:bg-primary-light transition-colors"
          >
            <Plus size={16} />
            Tambah Transaksi Berulang
          </button>

          {/* Add Form */}
          {showForm && (
            <div className="bg-white rounded-3xl shadow-card p-5 space-y-3">
              {/* Type */}
              <div className="flex gap-2 bg-surface-bg p-1 rounded-xl">
                <button onClick={() => { setFormType('expense'); setFormCategoryId('') }} className={`flex-1 py-2 rounded-lg text-[0.75rem] font-semibold ${formType === 'expense' ? 'bg-accent text-white' : 'text-[#6B7280]'}`}>
                  Pengeluaran
                </button>
                <button onClick={() => { setFormType('income'); setFormCategoryId('') }} className={`flex-1 py-2 rounded-lg text-[0.75rem] font-semibold ${formType === 'income' ? 'bg-primary text-white' : 'text-[#6B7280]'}`}>
                  Pemasukan
                </button>
              </div>

              {/* Amount */}
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formAmount}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^\d]/g, '')
                    setFormAmount(raw ? parseInt(raw).toLocaleString('id-ID') : '')
                  }}
                  placeholder="Nominal"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E5E7EB] text-[0.875rem] font-semibold focus:outline-none focus:border-primary"
                />
              </div>

              {/* Category */}
              <select
                value={formCategoryId}
                onChange={(e) => setFormCategoryId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-[0.875rem] bg-white focus:outline-none focus:border-primary"
              >
                <option value="">Pilih kategori</option>
                {filteredCats.map((c) => (
                  <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                ))}
              </select>

              {/* Note */}
              <input
                type="text"
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                placeholder="Catatan (contoh: Bayar listrik)"
                className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-[0.875rem] focus:outline-none focus:border-primary"
              />

              {/* Frequency */}
              <div className="flex gap-2">
                <button onClick={() => setFormFrequency('monthly')} className={`flex-1 py-2.5 rounded-xl text-[0.75rem] font-semibold ${formFrequency === 'monthly' ? 'bg-primary text-white' : 'bg-surface-bg text-[#6B7280]'}`}>
                  Setiap bulan
                </button>
                <button onClick={() => setFormFrequency('weekly')} className={`flex-1 py-2.5 rounded-xl text-[0.75rem] font-semibold ${formFrequency === 'weekly' ? 'bg-primary text-white' : 'bg-surface-bg text-[#6B7280]'}`}>
                  Setiap minggu
                </button>
              </div>

              {/* Day selector */}
              {formFrequency === 'monthly' ? (
                <div>
                  <label className="text-[0.625rem] text-[#6B7280] font-semibold uppercase tracking-wider">Tanggal</label>
                  <select value={formDayOfMonth} onChange={(e) => setFormDayOfMonth(parseInt(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-[0.875rem] bg-white mt-1">
                    {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>Tanggal {d}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="text-[0.625rem] text-[#6B7280] font-semibold uppercase tracking-wider">Hari</label>
                  <select value={formDayOfWeek} onChange={(e) => setFormDayOfWeek(parseInt(e.target.value))} className="w-full px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-[0.875rem] bg-white mt-1">
                    {DAY_NAMES.map((name, i) => (
                      <option key={i} value={i}>{name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Personal toggle */}
              {formType === 'expense' && (
                <div className="flex items-center justify-between py-2">
                  <span className="text-[0.8125rem] text-[#6B7280]">Pengeluaran pribadi?</span>
                  <button onClick={() => setFormIsPersonal(!formIsPersonal)} className={`w-10 h-6 rounded-full transition-colors ${formIsPersonal ? 'bg-primary' : 'bg-gray-300'}`}>
                    <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${formIsPersonal ? 'translate-x-4' : 'translate-x-0.5'}`} />
                  </button>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-gray-100 text-[#6B7280] font-semibold rounded-xl text-[0.8125rem]">Batal</button>
                <button onClick={handleAdd} disabled={isSaving || !formCategoryId || !formAmount} className="flex-1 py-3 bg-primary text-white font-semibold rounded-xl text-[0.8125rem] disabled:opacity-50">
                  {isSaving ? '...' : 'Simpan'}
                </button>
              </div>
            </div>
          )}

          {/* List */}
          {recurrings.length === 0 && !showForm ? (
            <div className="bg-white rounded-3xl p-8 text-center shadow-card">
              <span className="text-5xl block mb-3">🔄</span>
              <p className="text-[0.875rem] font-medium text-[#1A1D1E]">Belum ada transaksi berulang.</p>
              <p className="text-[0.75rem] text-[#9CA3AF] mt-1">Tambahkan pengeluaran rutin seperti listrik, gaji, atau langganan.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recurrings.map((rec) => (
                <div key={rec.id} className={`bg-white rounded-2xl shadow-card p-4 ${!rec.is_active ? 'opacity-50' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${rec.type === 'income' ? 'bg-primary-light' : 'bg-accent-light'}`}>
                      <span className="text-lg">{rec.category?.icon || '📝'}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[0.8125rem] font-semibold text-[#1A1D1E] truncate">
                        {rec.note || rec.category?.name || 'Transaksi'}
                      </p>
                      <p className="text-[0.6875rem] text-[#9CA3AF]">
                        {rec.frequency === 'weekly'
                          ? `Setiap ${DAY_NAMES[rec.day_of_week || 0]}`
                          : `Setiap tgl ${rec.day_of_month}`
                        }
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`text-[0.8125rem] font-bold ${rec.type === 'income' ? 'text-primary-dark' : 'text-accent'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatRupiah(rec.amount)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-surface-border">
                    <button
                      onClick={() => handleToggleActive(rec.id, rec.is_active)}
                      className={`text-[0.6875rem] font-semibold px-3 py-1 rounded-full ${rec.is_active ? 'bg-primary-light text-primary' : 'bg-gray-100 text-[#9CA3AF]'}`}
                    >
                      {rec.is_active ? '✓ Aktif' : 'Nonaktif'}
                    </button>
                    {deleteConfirmId === rec.id ? (
                      <div className="flex gap-1">
                        <button onClick={() => handleDelete(rec.id)} className="px-2 py-1 bg-accent text-white text-[0.625rem] font-semibold rounded-lg">Hapus</button>
                        <button onClick={() => setDeleteConfirmId(null)} className="px-2 py-1 bg-gray-100 text-[#6B7280] text-[0.625rem] font-semibold rounded-lg">Batal</button>
                      </div>
                    ) : (
                      <button onClick={() => setDeleteConfirmId(rec.id)} className="text-[#9CA3AF] p-1">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
