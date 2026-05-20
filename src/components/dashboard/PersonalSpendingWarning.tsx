'use client'

interface PersonalSpendingWarningProps {
  percentage: number
  period: string
}

export default function PersonalSpendingWarning({ percentage, period }: PersonalSpendingWarningProps) {
  // Hanya tampil jika > 20%
  if (percentage <= 20) return null

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <span className="text-xl flex-shrink-0">⚠️</span>
        <p className="text-sm text-amber-800">
          Pengeluaran pribadi kamu{' '}
          <span className="font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {percentage.toFixed(0)}%
          </span>{' '}
          dari kas usaha {period}.
        </p>
      </div>
    </div>
  )
}
