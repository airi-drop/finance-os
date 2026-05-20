'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { formatRupiah } from '@/lib/utils'
import PageHeader from '@/components/shared/PageHeader'
import { Trash2, Pencil, Save } from 'lucide-react'

interface SavedProduct {
  id: string
  name: string
  modal: number
  biaya_tambahan: number
  harga_jual: number
  target_margin: number
}

type TabType = 'calc' | 'products'

function getMarginStatus(margin: number) {
  if (margin > 30) return { label: 'Untung', color: 'text-primary-dark', bg: 'bg-primary-light' }
  if (margin > 15) return { label: 'Oke', color: 'text-[#F59E0B]', bg: 'bg-[#FFFBEB]' }
  if (margin > 0) return { label: 'Tipis', color: 'text-orange-600', bg: 'bg-orange-50' }
  return { label: 'Rugi', color: 'text-accent', bg: 'bg-accent-light' }
}

export default function CalculatorPage() {
  const supabase = createClient()
  const [tab, setTab] = useState<TabType>('calc')

  // Calculator state
  const [modal, setModal] = useState(0)
  const [modalDisplay, setModalDisplay] = useState('')
  const [biayaTambahan, setBiayaTambahan] = useState(0)
  const [biayaDisplay, setBiayaDisplay] = useState('')
  const [hargaJual, setHargaJual] = useState(0)
  const [hargaDisplay, setHargaDisplay] = useState('')
  const [targetMargin, setTargetMargin] = useState(30)

  // Save product state
  const [showSaveForm, setShowSaveForm] = useState(false)
  const [productName, setProductName] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Products tab state
  const [products, setProducts] = useState<SavedProduct[]>([])
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editModal, setEditModal] = useState(0)
  const [editHarga, setEditHarga] = useState(0)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  const hasFetched = useRef(false)

  // Calculations
  const hpp = modal + biayaTambahan
  const hargaJualMinimal = targetMargin < 100 ? Math.ceil(hpp / (1 - targetMargin / 100)) : 0
  const marginActual = hargaJual > 0 ? ((hargaJual - hpp) / hargaJual) * 100 : 0
  const showResult = hpp > 0 && hargaJual > 0

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true
    loadProducts()
  }, [])

  async function loadProducts() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setIsLoadingProducts(false); return }

    const { data } = await supabase
      .from('saved_products')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    setProducts(data || [])
    setIsLoadingProducts(false)
  }

  function handleRupiahInput(value: string, setNum: (n: number) => void, setDisplay: (s: string) => void) {
    const raw = value.replace(/[^\d]/g, '')
    const num = parseInt(raw) || 0
    setNum(num)
    setDisplay(num > 0 ? num.toLocaleString('id-ID') : '')
  }

  async function handleSaveProduct() {
    if (!productName.trim() || hpp <= 0 || hargaJual <= 0) return
    setIsSaving(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setIsSaving(false); return }

    const { error } = await supabase.from('saved_products').insert({
      user_id: user.id,
      name: productName.trim(),
      modal,
      biaya_tambahan: biayaTambahan,
      harga_jual: hargaJual,
      target_margin: targetMargin,
    })

    if (!error) {
      setShowSaveForm(false)
      setProductName('')
      loadProducts()
    }
    setIsSaving(false)
  }

  async function handleUpdateProduct(id: string) {
    await supabase.from('saved_products')
      .update({ modal: editModal, harga_jual: editHarga, updated_at: new Date().toISOString() })
      .eq('id', id)

    setEditingId(null)
    loadProducts()
  }

  async function handleDeleteProduct(id: string) {
    await supabase.from('saved_products').delete().eq('id', id)
    setDeleteConfirmId(null)
    loadProducts()
  }

  const status = getMarginStatus(marginActual)
  const lowMarginProducts = products.filter((p) => {
    const m = p.harga_jual > 0 ? ((p.harga_jual - p.modal - p.biaya_tambahan) / p.harga_jual) * 100 : 0
    return m < 15 && m >= 0
  })

  const inputClass = "w-full pl-11 pr-4 py-3.5 rounded-2xl border border-[#E5E7EB] text-[0.9375rem] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 bg-white transition-all font-semibold"

  return (
    <div className="min-h-screen bg-surface-bg pb-24">
      <div className="max-w-[430px] mx-auto">
        <PageHeader title="Kalkulator" subtitle="Cek margin produkmu" />

        <div className="px-4 pt-4 space-y-4">
          {/* Tab Selector */}
          <div className="flex gap-1 bg-white rounded-2xl p-1.5 shadow-card">
            <button
              onClick={() => setTab('calc')}
              className={`flex-1 py-2.5 rounded-xl text-[0.75rem] font-semibold transition-all min-h-[36px] ${
                tab === 'calc' ? 'bg-primary text-white shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              🧮 Hitung
            </button>
            <button
              onClick={() => setTab('products')}
              className={`flex-1 py-2.5 rounded-xl text-[0.75rem] font-semibold transition-all min-h-[36px] ${
                tab === 'products' ? 'bg-primary text-white shadow-sm' : 'text-[#6B7280]'
              }`}
            >
              📦 Produk Saya
            </button>
          </div>

          {/* TAB: HITUNG */}
          {tab === 'calc' && (
            <>
              <div className="bg-white rounded-3xl p-5 shadow-card space-y-4">
                <div>
                  <label className="block text-[0.625rem] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">Modal / Biaya Produksi</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm">Rp</span>
                    <input type="text" inputMode="numeric" value={modalDisplay} onChange={(e) => handleRupiahInput(e.target.value, setModal, setModalDisplay)} placeholder="0" className={inputClass} style={{ fontVariantNumeric: 'tabular-nums' }} />
                  </div>
                </div>

                <div>
                  <label className="block text-[0.625rem] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">Biaya Lain-lain <span className="text-[#D1D5DB]">(opsional)</span></label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm">Rp</span>
                    <input type="text" inputMode="numeric" value={biayaDisplay} onChange={(e) => handleRupiahInput(e.target.value, setBiayaTambahan, setBiayaDisplay)} placeholder="0" className={inputClass} style={{ fontVariantNumeric: 'tabular-nums' }} />
                  </div>
                </div>

                <div>
                  <label className="block text-[0.625rem] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">Harga Jual Sekarang</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-sm">Rp</span>
                    <input type="text" inputMode="numeric" value={hargaDisplay} onChange={(e) => handleRupiahInput(e.target.value, setHargaJual, setHargaDisplay)} placeholder="0" className={inputClass} style={{ fontVariantNumeric: 'tabular-nums' }} />
                  </div>
                </div>

                <div>
                  <label className="block text-[0.625rem] font-semibold text-[#6B7280] mb-2 uppercase tracking-wider">
                    Target Keuntungan: <span className="text-primary text-sm">{targetMargin}%</span>
                  </label>
                  <div className="flex gap-2 mb-3">
                    {[20, 30, 50].map((pct) => (
                      <button key={pct} onClick={() => setTargetMargin(pct)} className={`flex-1 py-2.5 rounded-xl text-[0.8125rem] font-semibold transition-all min-h-[40px] ${targetMargin === pct ? 'bg-primary text-white shadow-sm' : 'bg-surface-bg text-[#6B7280]'}`}>
                        {pct}%
                      </button>
                    ))}
                  </div>
                  <input type="range" min="5" max="80" value={targetMargin} onChange={(e) => setTargetMargin(parseInt(e.target.value))} className="w-full accent-primary h-2" />
                </div>
              </div>

              {/* Result */}
              {showResult && (
                <div className={`${getMarginStatus(marginActual).bg} rounded-3xl p-5 border border-surface-border space-y-4`}>
                  <div className="text-center">
                    <span className={`inline-block px-4 py-1.5 rounded-full text-[0.875rem] font-bold ${status.color} bg-white/70`}>
                      {status.label} {marginActual > 30 ? '✅' : marginActual > 0 ? '⚠️' : '❌'}
                    </span>
                  </div>

                  <div className="text-center">
                    <p className="text-[0.625rem] text-[#6B7280] uppercase tracking-wider">Margin kamu</p>
                    <p className={`text-[2rem] font-bold ${status.color}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {marginActual.toFixed(1)}%
                    </p>
                  </div>

                  <div className="bg-white/60 rounded-2xl p-4 space-y-2">
                    <div className="flex justify-between text-[0.8125rem]">
                      <span className="text-[#6B7280]">HPP Total</span>
                      <span className="font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatRupiah(hpp)}</span>
                    </div>
                    <div className="flex justify-between text-[0.8125rem]">
                      <span className="text-[#6B7280]">Harga Jual Minimal ({targetMargin}%)</span>
                      <span className="font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatRupiah(hargaJualMinimal)}</span>
                    </div>
                  </div>

                  <div className="bg-white/50 rounded-2xl p-3">
                    <p className="text-[0.75rem] text-[#6B7280]">
                      💡 Dari setiap <b>Rp 100.000</b> penjualan, kamu bawa pulang <b className="text-primary-dark">{formatRupiah(Math.round(marginActual * 1000))}</b>.
                    </p>
                  </div>

                  {/* Save as product */}
                  {!showSaveForm ? (
                    <button
                      onClick={() => setShowSaveForm(true)}
                      className="w-full py-3 border-2 border-dashed border-primary/40 text-primary font-semibold rounded-2xl text-[0.8125rem] hover:bg-primary-light transition-colors"
                    >
                      💾 Simpan sebagai Produk
                    </button>
                  ) : (
                    <div className="bg-white rounded-2xl p-4 space-y-3">
                      <input
                        type="text"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        placeholder="Nama produk (contoh: Nasi Goreng)"
                        className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] text-[0.875rem] focus:outline-none focus:border-primary"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => setShowSaveForm(false)} className="flex-1 py-2.5 bg-gray-100 text-[#6B7280] font-semibold rounded-xl text-[0.75rem]">
                          Batal
                        </button>
                        <button onClick={handleSaveProduct} disabled={!productName.trim() || isSaving} className="flex-1 py-2.5 bg-primary text-white font-semibold rounded-xl text-[0.75rem] disabled:opacity-50 flex items-center justify-center gap-1">
                          <Save size={14} />
                          {isSaving ? '...' : 'Simpan'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!showResult && (
                <div className="bg-white rounded-3xl p-8 text-center shadow-card">
                  <span className="text-5xl block mb-3">🧮</span>
                  <p className="text-[0.875rem] text-[#9CA3AF]">Isi modal dan harga jual untuk lihat hasilnya</p>
                </div>
              )}
            </>
          )}

          {/* TAB: PRODUK SAYA */}
          {tab === 'products' && (
            <>
              {/* Warning for low margin products */}
              {lowMarginProducts.length > 0 && (
                <div className="bg-[#FFFBEB] border border-[#F59E0B]/20 rounded-2xl p-4">
                  {lowMarginProducts.map((p) => {
                    const m = ((p.harga_jual - p.modal - p.biaya_tambahan) / p.harga_jual * 100).toFixed(0)
                    return (
                      <p key={p.id} className="text-[0.75rem] text-[#92400E] leading-relaxed">
                        ⚠️ <b>{p.name}</b> margin-nya tinggal {m}%. Pertimbangkan naikkan harga atau kurangi biaya.
                      </p>
                    )
                  })}
                </div>
              )}

              {isLoadingProducts ? (
                <div className="animate-pulse space-y-3">
                  {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-gray-200 rounded-3xl" />)}
                </div>
              ) : products.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center shadow-card">
                  <span className="text-5xl block mb-3">📦</span>
                  <p className="text-[0.875rem] font-medium text-[#1A1D1E]">Belum ada produk tersimpan.</p>
                  <p className="text-[0.75rem] text-[#9CA3AF] mt-1">Hitung dulu di tab Hitung, lalu simpan.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {products.map((p) => {
                    const pHpp = p.modal + p.biaya_tambahan
                    const pMargin = p.harga_jual > 0 ? ((p.harga_jual - pHpp) / p.harga_jual) * 100 : 0
                    const pStatus = getMarginStatus(pMargin)
                    const isEditing = editingId === p.id

                    return (
                      <div key={p.id} className="bg-white rounded-3xl shadow-card p-4">
                        {!isEditing ? (
                          <>
                            <div className="flex items-start justify-between mb-2">
                              <p className="text-[0.875rem] font-bold text-[#1A1D1E]">{p.name}</p>
                              <span className={`text-[0.625rem] font-bold px-2 py-0.5 rounded-full ${pStatus.color} ${pStatus.bg}`}>
                                {pStatus.label} {pMargin.toFixed(0)}%
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[0.75rem] text-[#6B7280] mb-3" style={{ fontVariantNumeric: 'tabular-nums' }}>
                              <span>HPP {formatRupiah(pHpp)}</span>
                              <span>→</span>
                              <span>Jual {formatRupiah(p.harga_jual)}</span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => { setEditingId(p.id); setEditModal(p.modal); setEditHarga(p.harga_jual) }}
                                className="flex items-center gap-1 px-3 py-1.5 bg-surface-bg text-[#6B7280] rounded-lg text-[0.6875rem] font-medium"
                              >
                                <Pencil size={12} /> Edit
                              </button>
                              <button
                                onClick={() => setDeleteConfirmId(p.id)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-accent-light text-accent rounded-lg text-[0.6875rem] font-medium"
                              >
                                <Trash2 size={12} /> Hapus
                              </button>
                            </div>

                            {deleteConfirmId === p.id && (
                              <div className="mt-3 flex gap-2">
                                <button onClick={() => handleDeleteProduct(p.id)} className="flex-1 py-2 bg-accent text-white text-[0.75rem] font-semibold rounded-lg">Yakin Hapus</button>
                                <button onClick={() => setDeleteConfirmId(null)} className="flex-1 py-2 bg-gray-100 text-[#6B7280] text-[0.75rem] font-semibold rounded-lg">Batal</button>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="space-y-3">
                            <p className="text-[0.8125rem] font-bold text-[#1A1D1E]">Edit: {p.name}</p>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[0.625rem] text-[#6B7280] font-semibold">Modal</label>
                                <input type="number" value={editModal} onChange={(e) => setEditModal(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-[0.8125rem]" />
                              </div>
                              <div>
                                <label className="text-[0.625rem] text-[#6B7280] font-semibold">Harga Jual</label>
                                <input type="number" value={editHarga} onChange={(e) => setEditHarga(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-[0.8125rem]" />
                              </div>
                            </div>
                            {/* Margin comparison */}
                            {editModal !== p.modal || editHarga !== p.harga_jual ? (
                              <div className="bg-info-light rounded-lg p-2">
                                <p className="text-[0.6875rem] text-info">
                                  Margin: {pMargin.toFixed(0)}% → {editHarga > 0 ? ((editHarga - editModal - p.biaya_tambahan) / editHarga * 100).toFixed(0) : 0}%
                                  {editModal > p.modal && ' (modal naik)'}
                                </p>
                              </div>
                            ) : null}
                            <div className="flex gap-2">
                              <button onClick={() => setEditingId(null)} className="flex-1 py-2 bg-gray-100 text-[#6B7280] text-[0.75rem] font-semibold rounded-lg">Batal</button>
                              <button onClick={() => handleUpdateProduct(p.id)} className="flex-1 py-2 bg-primary text-white text-[0.75rem] font-semibold rounded-lg">Simpan</button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
