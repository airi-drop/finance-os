'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const supabase = createClient()
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })

      if (signInError) {
        if (signInError.message.includes('Invalid login credentials')) {
          setError('Email atau password salah. Coba cek lagi ya.')
        } else if (signInError.message.includes('Email not confirmed')) {
          setError('Email belum dikonfirmasi. Cek inbox email kamu ya.')
        } else {
          setError('Gagal login. Coba lagi ya.')
        }
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Koneksi bermasalah. Cek internet kamu ya.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[380px] space-y-8">
        {/* Logo */}
        <div className="text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary-dark rounded-3xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-primary/20">
            <span className="text-4xl">💰</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1A1D1E]">Finance OS</h1>
          <p className="text-sm text-[#6B7280] mt-1.5">
            Masuk untuk pantau keuangan usahamu
          </p>
        </div>

        {error && (
          <div className="bg-accent-light border border-accent/20 rounded-2xl p-4 text-sm text-accent">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-[11px] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@contoh.com"
              className="w-full px-4 py-3.5 rounded-xl border border-[#E5E7EB] text-[15px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-[11px] font-semibold text-[#6B7280] mb-1.5 uppercase tracking-wider">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              className="w-full px-4 py-3.5 rounded-xl border border-[#E5E7EB] text-[15px] focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold rounded-xl text-[15px] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
            style={{ height: '52px' }}
          >
            {isLoading ? 'Masuk...' : 'Masuk'}
          </button>
        </form>

        <p className="text-center text-sm text-[#6B7280]">
          Belum punya akun?{' '}
          <Link href="/register" className="text-primary font-semibold">
            Daftar gratis
          </Link>
        </p>
      </div>
    </div>
  )
}
