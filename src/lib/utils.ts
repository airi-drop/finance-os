import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { HealthStatus } from '@/types'

// Utility untuk menggabungkan Tailwind classes (dibutuhkan shadcn/ui)
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format angka menjadi format Rupiah
 * Contoh: 150000 → "Rp 150.000"
 */
export function formatRupiah(amount: number): string {
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)

  // Intl menghasilkan "Rp150.000", kita tambahkan spasi
  return formatted.replace('Rp', 'Rp ')
}

/**
 * Parse string Rupiah menjadi angka
 * Contoh: "Rp 150.000" → 150000
 */
export function parseRupiah(str: string): number {
  // Hapus semua karakter non-digit
  const cleaned = str.replace(/[^\d]/g, '')
  return parseInt(cleaned, 10) || 0
}

/**
 * Mendapatkan sapaan berdasarkan jam saat ini
 * 05:00-10:59 → "Selamat pagi"
 * 11:00-14:59 → "Selamat siang"
 * 15:00-17:59 → "Selamat sore"
 * 18:00-04:59 → "Selamat malam"
 */
export function getGreeting(): string {
  const hour = new Date().getHours()

  if (hour >= 5 && hour < 11) return 'Selamat pagi'
  if (hour >= 11 && hour < 15) return 'Selamat siang'
  if (hour >= 15 && hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

/**
 * Menghitung status kesehatan keuangan berdasarkan Profit Margin
 * Profit Margin = (Income - Expense) / Income * 100
 *
 * - sehat: Profit Margin > 20%
 * - hati-hati: Profit Margin 0–20%
 * - kritis: Profit Margin < 0% (merugi)
 */
export function calculateHealthStatus(income: number, expense: number): HealthStatus {
  if (income === 0) return 'kritis'

  const profitMargin = ((income - expense) / income) * 100

  if (profitMargin > 20) return 'sehat'
  if (profitMargin >= 0) return 'hati-hati'
  return 'kritis'
}

/**
 * Mendapatkan range minggu ini (Senin - Minggu)
 */
export function getWeekRange(): { start: Date; end: Date } {
  const now = new Date()
  const dayOfWeek = now.getDay()

  // Hitung hari Senin (day 1). Jika hari Minggu (0), mundur 6 hari
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1

  const start = new Date(now)
  start.setDate(now.getDate() - diffToMonday)
  start.setHours(0, 0, 0, 0)

  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)

  return { start, end }
}
