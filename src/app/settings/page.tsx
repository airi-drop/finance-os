'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { BusinessType, UserProfile } from '@/types'
import PageHeader from '@/components/shared/PageHeader'
import { LogOut, Download } from 'lucide-react'

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: 'online_seller', label: 'Online Seller' },
  { value: 'food_business', label: 'Bisnis Makanan' },
  { value: 'reseller', label: 'Reseller' },
  { value: 'service', label: 'Jasa' },
  { value: 'fashion_skincare', label: 'Fashion / Skincare' },
  { value: 'other', label: 'Lainnya' },
]

export default function SettingsPage() {
  const router = useRouter()
  const supabase = createClient()
  const hasFetched = useRef(false)

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  // Editable fields
  const [name, setName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [businessType, setBusinessType] = useState<BusinessType>('other')

  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (data) {
        setProfile(data)
        setName(data.name)
        setBusinessName(data.business_name)
        setBusinessType(data.business_type as BusinessType)
      }
      setIsLoading(false)
    }
    load()
  }, [supabase])

  async function handleSave() {
    if (!profile) return
    setIsSaving(true)

    await supabase
      .from('user_profiles')
      .update({ name, business_name: businessName, business_type: businessType })
      .eq('id', profile.id)

    setIsSaving(false)
  }

  const [exportMonth, setExportMonth] = useState(
    `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`
  )
  const [isExporting, setIsExporting] = useState(false)
  const [exportSuccess, setExportSuccess] = useState('')

  async function handleExport(url: string) {
    setIsExporting(true)
    setExportSuccess('')
    try {
      const res = await fetch(url)
      if (!res.ok) {
        const json = await res.json()
        setExportSuccess(json.error || 'Gagal export.')
        return
      }
      const blob = await res.blob()
      const disposition = res.headers.get('Content-Disposition') || ''
      const filenameMatch = disposition.match(/filename="(.+)"/)
      const filename = filenameMatch ? filenameMatch[1] : 'export.csv'

      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = blobUrl
      a.download = filename
      a.click()
      URL.revokeObjectURL(blobUrl)
      setExportSuccess('File berhasil didownload!')
      setTimeout(() => setExportSuccess(''), 3000)
    } catch {
      setExportSuccess('Gagal export. Cek koneksi kamu.')
    } finally {
      setIsExporting(false)
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-bg pb-24">
        <div className="max-w-[430px] mx-auto">
          <PageHeader title="Pengaturan" />
          <div className="px-4 pt-4 animate-pulse space-y-4">
            <div className="h-40 bg-gray-200 rounded-3xl" />
            <div className="h-32 bg-gray-200 rounded-3xl" />
            <div className="h-24 bg-gray-200 rounded-3xl" />
          </div>
        </div>
      </div>
    )
  }

  const initials = name ? name.charAt(0).toUpperCase() : '?'

  return (
    <div className="min-h-screen bg-surface-bg pb-24">
      <div className="max-w-[430px] mx-auto">
        <PageHeader title="Pengaturan" />

        <div className="px-4 pt-4 space-y-4">
          {/* Profile Section */}
          <div className="bg-white rounded-3xl shadow-card p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
                <span className="text-white font-bold text-lg">{initials}</span>
              </div>
              <div>
                <p className="text-[0.8125rem] font-semibold text-[#1A1D1E]">{name}</p>
                <p className="text-[0.6875rem] text-[#6B7280]">{businessName}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[0.625rem] font-semibold text-[#6B7280] mb-1 uppercase tracking-wider">Nama</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-[#E5E7EB] text-[0.875rem] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>
              <div>
                <label className="block text-[0.625rem] font-semibold text-[#6B7280] mb-1 uppercase tracking-wider">Nama Usaha</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-[#E5E7EB] text-[0.875rem] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>
              <div>
                <label className="block text-[0.625rem] font-semibold text-[#6B7280] mb-1 uppercase tracking-wider">Jenis Usaha</label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                  className="w-full px-3.5 py-3 rounded-xl border border-[#E5E7EB] text-[0.875rem] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 bg-white"
                >
                  {BUSINESS_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold rounded-xl text-[0.8125rem] disabled:opacity-50 shadow-sm shadow-primary/20"
              >
                {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>

          {/* Data & Export */}
          <div className="bg-white rounded-3xl shadow-card p-5 space-y-4">
            <h3 className="text-[0.8125rem] font-bold text-[#1A1D1E]">Data & Export</h3>

            {/* Export bulan ini */}
            <button
              onClick={() => handleExport(`/api/export/transactions?month=${new Date().toISOString().substring(0, 7)}`)}
              disabled={isExporting}
              className="w-full flex items-center justify-center gap-2 py-3 border border-primary text-primary font-semibold rounded-xl text-[0.8125rem] hover:bg-primary-light transition-colors disabled:opacity-50"
            >
              <Download size={16} />
              Export Transaksi Bulan Ini
            </button>

            {/* Export semua */}
            <button
              onClick={() => handleExport('/api/export/transactions?month=all')}
              disabled={isExporting}
              className="w-full flex items-center justify-center gap-2 py-3 border border-primary text-primary font-semibold rounded-xl text-[0.8125rem] hover:bg-primary-light transition-colors disabled:opacity-50"
            >
              <Download size={16} />
              Export Semua Transaksi
            </button>

            {/* Export bulan tertentu */}
            <div className="flex gap-2">
              <input
                type="month"
                value={exportMonth}
                onChange={(e) => setExportMonth(e.target.value)}
                className="flex-1 px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-[0.8125rem] focus:outline-none focus:border-primary"
              />
              <button
                onClick={() => handleExport(`/api/export/transactions?month=${exportMonth}`)}
                disabled={isExporting}
                className="px-4 py-2.5 border border-primary text-primary font-semibold rounded-xl text-[0.75rem] hover:bg-primary-light transition-colors disabled:opacity-50"
              >
                {isExporting ? '...' : 'Export'}
              </button>
            </div>

            {/* Export laporan bulanan */}
            <button
              onClick={() => handleExport('/api/export/monthly')}
              disabled={isExporting}
              className="w-full flex items-center justify-center gap-2 py-3 border border-info text-info font-semibold rounded-xl text-[0.8125rem] hover:bg-info-light transition-colors disabled:opacity-50"
            >
              <Download size={16} />
              Export Laporan Bulanan
            </button>

            {/* Toast */}
            {exportSuccess && (
              <p className={`text-[0.75rem] text-center font-medium ${exportSuccess.includes('berhasil') ? 'text-primary' : 'text-accent'}`}>
                {exportSuccess}
              </p>
            )}
          </div>

          {/* Recurring Transactions */}
          <a
            href="/recurring"
            className="block bg-white rounded-3xl shadow-card p-5 active:bg-gray-50 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-lg">🔄</span>
                <div>
                  <p className="text-[0.8125rem] font-semibold text-[#1A1D1E]">Transaksi Berulang</p>
                  <p className="text-[0.6875rem] text-[#6B7280]">Kelola pengeluaran rutin otomatis</p>
                </div>
              </div>
              <span className="text-[#9CA3AF]">→</span>
            </div>
          </a>

          {/* About */}
          <div className="bg-white rounded-3xl shadow-card p-5">
            <p className="text-[0.8125rem] font-semibold text-[#1A1D1E]">Finance OS v1.0</p>
            <p className="text-[0.6875rem] text-[#6B7280] mt-1">Dibuat untuk UMKM Indonesia 🇮🇩</p>
          </div>

          {/* Logout */}
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="w-full py-3.5 bg-accent-light border border-accent/20 text-accent font-semibold rounded-2xl text-[0.8125rem] transition-colors active:bg-red-100"
          >
            <div className="flex items-center justify-center gap-2">
              <LogOut size={16} />
              <span>Keluar</span>
            </div>
          </button>
        </div>
      </div>

      {/* Logout Confirmation */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowLogoutConfirm(false)} />
          <div className="relative bg-white rounded-3xl p-6 w-full max-w-[320px] shadow-elevated">
            <h3 className="text-[1rem] font-bold text-[#1A1D1E] text-center">Yakin mau keluar?</h3>
            <p className="text-[0.8125rem] text-[#6B7280] text-center mt-2">
              Semua data kamu tetap aman.
            </p>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-3 bg-gray-100 text-[#6B7280] font-semibold rounded-xl text-[0.8125rem]"
              >
                Batal
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 py-3 bg-accent text-white font-semibold rounded-xl text-[0.8125rem]"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
