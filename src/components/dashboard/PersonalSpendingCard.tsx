'use client'

import { formatRupiah } from '@/lib/utils'

interface PersonalSpendingCardProps {
  personalAmount: number
  totalExpense: number
  period: string
}

function getStatus(pct: number) {
  if (pct <= 15) return { label: 'Aman 👍', color: '#00C48C', bg: 'bg-primary-light', barColor: 'bg-primary' }
  if (pct <= 25) return { label: 'Mulai Perhatikan ⚠️', color: '#F59E0B', bg: 'bg-[#FFFBEB]', barColor: 'bg-[#F59E0B]' }
  if (pct <= 40) return { label: 'Cukup Tinggi 😬', color: '#F97316', bg: 'bg-orange-50', barColor: 'bg-orange-500' }
  return { label: 'Terlalu Banyak 🚨', color: '#FF6B6B', bg: 'bg-accent-light', barColor: 'bg-accent' }
}

export default function PersonalSpendingCard({ personalAmount, totalExpense, period }: PersonalSpendingCardProps) {
  const pct = totalExpense > 0 ? (personalAmount / totalExpense) * 100 : 0
  const status = getStatus(pct)

  return (
    <div className="bg-white rounded-3xl shadow-card p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[0.8125rem] font-bold text-[#1A1D1E]">Uang Pribadi dari Kas Usaha</h3>
        <span className="text-[0.625rem] text-[#9CA3AF] font-medium">{period}</span>
      </div>

      {/* Nominal besar */}
      <p
        className="text-[1.5rem] font-bold mb-3"
        style={{ color: status.color, fontVariantNumeric: 'tabular-nums' }}
      >
        {formatRupiah(personalAmount)}
      </p>

      {/* Progress bar */}
      <div className="mb-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[0.6875rem] font-semibold" style={{ color: status.color }}>
            {status.label}
          </span>
          <span className="text-[0.6875rem] font-bold text-[#1A1D1E]" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {pct.toFixed(0)}%
          </span>
        </div>
        <div className="h-2.5 bg-surface-bg rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${status.barColor}`}
            style={{ width: `${Math.min(pct, 100)}%` }}
          />
        </div>
      </div>

      {/* Teks dinamis */}
      <p className="text-[0.75rem] text-[#6B7280] leading-relaxed mt-3">
        {pct > 0
          ? `${pct.toFixed(0)}% dari total pengeluaran usaha kamu dipakai untuk keperluan pribadi.`
          : 'Belum ada pengeluaran pribadi periode ini. Bagus! 🎉'
        }
      </p>

      {/* Tip conditional */}
      {pct > 20 && (
        <div className="mt-3 bg-[#FFFBEB] border border-[#F59E0B]/20 rounded-xl p-3">
          <p className="text-[0.6875rem] text-[#92400E] leading-relaxed">
            💡 Coba transfer rutin ke rekening pribadi setiap awal minggu supaya lebih terkontrol.
          </p>
        </div>
      )}
    </div>
  )
}
