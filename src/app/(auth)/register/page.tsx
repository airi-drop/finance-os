'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BusinessType } from '@/types'

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: 'online_seller', label: 'Online Seller (Shopee, TikTok Shop, dll)' },
  { value: 'food_business', label: 'Bisnis Makanan (warung, frozen food, dll)' },
  { value: 'reseller', label: 'Reseller' },
  { value: 'service', label: 'Jasa (laundry, barbershop, dll)' },
  { value: 'fashion_skincare', label: 'Fashion / Skincare' },
  { value: 'other', label: 'Lainnya' },
]

export default function RegisterPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [businessType, setBusinessType] = useState<BusinessType>('online_seller')

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const supabase = createClient()
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, business_name: businessName, business_type: businessType } },
      })

      if (signUpError) {
        console.error('[Register]', signUpError.message)
        if (signUpError.message.includes('already registered')) {
          setError('Email ini sudah terdaftar. Coba login atau pakai email lain.')
        } else if (signUpError.message.includes('password')) {
          setError('Password minimal 6 karakter ya.')
        } else {
          setError(`Gagal daftar: ${signUpError.message}`)
        }
        return
      }
      router.push('/onboarding')
    } catch {
      setError('Ada yang salah nih. Cek koneksi internet kamu ya.')
    } finally {
      setIsLoading(false)
    }
  }

  const inputClass = "w-full px-4 py-3.5 rounded-xl border border-[#E5E7EB] text-[15px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-[380px] space-y-6">
        <div className="text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary-dark rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-primary/20">
            <span className="text-4xl">💰</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1A1D1E]">Buat Akun Baru</h1>
          <p className="text-sm text-[#6B7280] mt-1.5">Mulai pantau keuangan usahamu</p>
        </div>

        {error && (
          <div className="bg-accent-light border border-accent/20 rounded-2xl p-4 text-sm text-accent">{error}</div>
        )}

        <form onSubmit={handleRegister} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">Nama lengkap</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Budi Santoso" className={inputClass} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@contoh.com" className={inputClass} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">Password</label>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 6 karakter" className={inputClass} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">Nama usaha</label>
            <input type="text" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Contoh: Warung Makan Bu Ani" className={inputClass} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">Jenis usaha</label>
            <select required value={businessType} onChange={(e) => setBusinessType(e.target.value as BusinessType)} className={inputClass}>
              {BUSINESS_TYPES.map((type) => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold rounded-xl text-[15px] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
            style={{ height: '52px' }}
          >
            {isLoading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
          </button>
        </form>

        <p className="text-center text-sm text-[#6B7280]">
          Sudah punya akun?{' '}
          <Link href="/login" className="text-primary font-semibold">Login di sini</Link>
        </p>
      </div>
    </div>
  )
}
