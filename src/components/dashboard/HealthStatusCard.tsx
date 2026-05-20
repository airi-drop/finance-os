'use client'

import { HealthStatus } from '@/types'
import { formatRupiah } from '@/lib/utils'

interface HealthStatusCardProps {
  status: HealthStatus
  profitMargin: number
  profit: number
}

export default function HealthStatusCard({ status, profitMargin, profit }: HealthStatusCardProps) {
  const statusConfig = {
    sehat: { label: 'Bisnis Sehat', emoji: '🟢', sub: 'Keuangan usahamu dalam kondisi baik' },
    'hati-hati': { label: 'Perlu Perhatian', emoji: '🟡', sub: 'Margin tipis, perhatikan pengeluaran' },
    kritis: { label: 'Cashflow Kritis', emoji: '🔴', sub: 'Pengeluaran melebihi pemasukan' },
  }

  const config = statusConfig[status]

  return (
    <div className="bg-white rounded-3xl shadow-card p-5 -mt-4 mx-4 relative z-10">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-sm">{config.emoji}</span>
          <span className="text-[13px] font-semibold text-[#1A1D1E]">{config.label}</span>
        </div>
        <span className="text-[11px] font-semibold text-primary bg-primary-light px-2.5 py-1 rounded-full">
          Margin {profitMargin.toFixed(0)}%
        </span>
      </div>
      <p className="text-[11px] text-[#6B7280] mb-3">{config.sub}</p>
      <div className="border-t border-surface-border pt-3">
        <p className="text-[10px] text-[#6B7280] uppercase tracking-wider font-semibold">Profit Periode Ini</p>
        <p className={`text-[28px] font-bold mt-0.5 ${profit >= 0 ? 'text-primary-dark' : 'text-accent'}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatRupiah(profit)}
        </p>
      </div>
    </div>
  )
}
