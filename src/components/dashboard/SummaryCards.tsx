'use client'

import { formatRupiah } from '@/lib/utils'
import { TrendingUp, TrendingDown, Wallet } from 'lucide-react'

interface SummaryCardsProps {
  income: number
  expense: number
  profit: number
}

export default function SummaryCards({ income, expense, profit }: SummaryCardsProps) {
  return (
    <div className="px-4">
      <div className="grid grid-cols-3 gap-2">
        {/* Pemasukan */}
        <div className="bg-white rounded-3xl shadow-card p-3">
          <div className="w-8 h-8 rounded-xl bg-primary-light flex items-center justify-center mb-2">
            <TrendingUp size={16} className="text-primary" />
          </div>
          <p className="text-[0.625rem] text-[#6B7280] uppercase tracking-wider font-semibold">Pemasukan</p>
          <p
            className="font-bold text-[#1A1D1E] mt-0.5"
            style={{ fontVariantNumeric: 'tabular-nums', fontSize: 'clamp(0.75rem, 3.5vw, 1rem)' }}
          >
            {formatRupiah(income)}
          </p>
        </div>

        {/* Pengeluaran */}
        <div className="bg-white rounded-3xl shadow-card p-3">
          <div className="w-8 h-8 rounded-xl bg-accent-light flex items-center justify-center mb-2">
            <TrendingDown size={16} className="text-accent" />
          </div>
          <p className="text-[0.625rem] text-[#6B7280] uppercase tracking-wider font-semibold">Pengeluaran</p>
          <p
            className="font-bold text-[#1A1D1E] mt-0.5"
            style={{ fontVariantNumeric: 'tabular-nums', fontSize: 'clamp(0.75rem, 3.5vw, 1rem)' }}
          >
            {formatRupiah(expense)}
          </p>
        </div>

        {/* Profit */}
        <div className="bg-white rounded-3xl shadow-card p-3">
          <div className="w-8 h-8 rounded-xl bg-info-light flex items-center justify-center mb-2">
            <Wallet size={16} className="text-info" />
          </div>
          <p className="text-[0.625rem] text-[#6B7280] uppercase tracking-wider font-semibold">Profit</p>
          <p
            className={`font-bold mt-0.5 ${profit >= 0 ? 'text-[#1A1D1E]' : 'text-accent'}`}
            style={{ fontVariantNumeric: 'tabular-nums', fontSize: 'clamp(0.75rem, 3.5vw, 1rem)' }}
          >
            {formatRupiah(profit)}
          </p>
        </div>
      </div>
    </div>
  )
}
