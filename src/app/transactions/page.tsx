'use client'

import { useEffect, useState } from 'react'
import { useTransactions } from '@/hooks/useTransactions'
import TransactionList from '@/components/transactions/TransactionList'
import QuickInputModal from '@/components/transactions/QuickInputModal'
import PageHeader from '@/components/shared/PageHeader'
import { formatRupiah } from '@/lib/utils'

export default function TransactionsPage() {
  const {
    transactions,
    isLoading,
    fetchTransactions,
    deleteTransaction,
    getTodaySummary,
  } = useTransactions()

  const [isModalOpen, setIsModalOpen] = useState(false)

  useEffect(() => {
    fetchTransactions()
  }, [fetchTransactions])

  const summary = getTodaySummary()

  return (
    <div className="min-h-screen bg-surface-bg pb-24">
      <div className="max-w-[430px] mx-auto">
        <PageHeader title="Transaksi" subtitle="Riwayat keuangan usaha" />

        {/* Today Summary */}
        <div className="px-4 -mt-3">
          <div className="bg-white rounded-3xl shadow-card p-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="text-center">
                <p className="text-[0.625rem] text-[#6B7280] uppercase tracking-wider font-semibold">Masuk</p>
                <p className="font-bold text-primary-dark mt-0.5" style={{ fontVariantNumeric: 'tabular-nums', fontSize: 'clamp(0.75rem, 3.5vw, 0.875rem)' }}>
                  {formatRupiah(summary.income)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-[0.625rem] text-[#6B7280] uppercase tracking-wider font-semibold">Keluar</p>
                <p className="font-bold text-accent mt-0.5" style={{ fontVariantNumeric: 'tabular-nums', fontSize: 'clamp(0.75rem, 3.5vw, 0.875rem)' }}>
                  {formatRupiah(summary.expense)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-[0.625rem] text-[#6B7280] uppercase tracking-wider font-semibold">Profit</p>
                <p className="font-bold text-info mt-0.5" style={{ fontVariantNumeric: 'tabular-nums', fontSize: 'clamp(0.75rem, 3.5vw, 0.875rem)' }}>
                  {formatRupiah(summary.profit)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Transaction List */}
        <div className="px-4 pt-4">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="animate-pulse flex items-center gap-3 p-4 bg-white rounded-3xl">
                  <div className="w-10 h-10 bg-gray-200 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                    <div className="h-2 bg-gray-200 rounded w-1/2" />
                  </div>
                  <div className="h-4 bg-gray-200 rounded w-20" />
                </div>
              ))}
            </div>
          ) : (
            <TransactionList
              transactions={transactions}
              onDelete={deleteTransaction}
            />
          )}
        </div>
      </div>

      {/* FAB */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-20 right-5 w-14 h-14 bg-gradient-to-br from-primary to-primary-dark text-white rounded-full shadow-[0_4px_20px_rgba(0,196,140,0.4)] flex items-center justify-center text-2xl transition-transform active:scale-90 z-40"
        aria-label="Catat transaksi baru"
      >
        +
      </button>

      <QuickInputModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => fetchTransactions()}
      />
    </div>
  )
}
