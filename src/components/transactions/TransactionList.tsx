'use client'

import { useState } from 'react'
import { Transaction } from '@/types'
import { formatRupiah } from '@/lib/utils'

interface TransactionListProps {
  transactions: Transaction[]
  onDelete: (id: string) => Promise<boolean>
}

function getCategoryBg(type: string, name?: string): string {
  if (type === 'income') return 'bg-primary-light'
  switch (name) {
    case 'Bahan Baku': return 'bg-orange-50'
    case 'Operasional': return 'bg-slate-100'
    case 'Transport': return 'bg-sky-50'
    case 'Marketing': return 'bg-pink-50'
    case 'Gaji': return 'bg-indigo-50'
    case 'Pribadi': return 'bg-amber-50'
    default: return 'bg-gray-100'
  }
}

export default function TransactionList({ transactions, onDelete }: TransactionListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12">
        <span className="text-5xl block mb-3">😴</span>
        <p className="text-[#1A1D1E] text-[15px] font-semibold">Belum ada transaksi.</p>
        <p className="text-[#6B7280] text-[13px] mt-1">Yuk catat yang pertama!</p>
      </div>
    )
  }

  const grouped = transactions.reduce<Record<string, Transaction[]>>((acc, tx) => {
    const date = tx.transaction_date
    if (!acc[date]) acc[date] = []
    acc[date].push(tx)
    return acc
  }, {})

  function formatDateHeader(dateStr: string): string {
    const date = new Date(dateStr + 'T00:00:00')
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1)
    const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    if (date.getTime() === today.getTime()) return 'Hari ini'
    if (date.getTime() === yesterday.getTime()) return 'Kemarin'
    return `${dayNames[date.getDay()]}, ${date.getDate()} ${monthNames[date.getMonth()]}`
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    const success = await onDelete(id)
    if (success) setConfirmDeleteId(null)
    setDeletingId(null)
  }

  return (
    <div className="space-y-5">
      {Object.entries(grouped).map(([date, txs]) => (
        <div key={date}>
          <p className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider mb-2 px-1">
            {formatDateHeader(date)}
          </p>
          <div className="bg-white rounded-3xl shadow-card overflow-hidden divide-y divide-surface-border">
            {txs.map((tx) => (
              <div key={tx.id} className="relative">
                <button
                  onClick={() => setConfirmDeleteId(confirmDeleteId === tx.id ? null : tx.id)}
                  className="w-full flex items-center gap-3 p-4 active:bg-gray-50 transition-colors text-left"
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${getCategoryBg(tx.type, tx.category?.name)}`}>
                    <span className="text-lg">{tx.category?.icon || '📝'}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-semibold text-[#1A1D1E] truncate">
                        {tx.category?.name || 'Tanpa kategori'}
                      </p>
                      {tx.is_personal && (
                        <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">
                          pribadi
                        </span>
                      )}
                    </div>
                    {tx.note && <p className="text-[11px] text-[#9CA3AF] truncate mt-0.5">{tx.note}</p>}
                  </div>
                  <span
                    className={`text-[14px] font-bold flex-shrink-0 ${tx.type === 'income' ? 'text-primary-dark' : 'text-accent'}`}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {tx.type === 'income' ? '+' : '-'}{formatRupiah(Number(tx.amount))}
                  </span>
                </button>

                {confirmDeleteId === tx.id && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex gap-1.5 z-10">
                    <button onClick={() => handleDelete(tx.id)} disabled={deletingId === tx.id} className="px-3 py-1.5 bg-accent text-white text-[11px] font-semibold rounded-lg disabled:opacity-50">
                      {deletingId === tx.id ? '...' : 'Hapus'}
                    </button>
                    <button onClick={() => setConfirmDeleteId(null)} className="px-3 py-1.5 bg-gray-100 text-[#6B7280] text-[11px] font-semibold rounded-lg">
                      Batal
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
