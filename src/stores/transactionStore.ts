import { create } from 'zustand'
import { Transaction } from '@/types'

interface TransactionState {
  transactions: Transaction[]
  isLoading: boolean
  error: string | null
  setTransactions: (transactions: Transaction[]) => void
  addTransaction: (transaction: Transaction) => void
  removeTransaction: (id: string) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  isLoading: false,
  error: null,

  setTransactions: (transactions) => set({ transactions }),

  addTransaction: (transaction) =>
    set({ transactions: [transaction, ...get().transactions] }),

  removeTransaction: (id) =>
    set({ transactions: get().transactions.filter((t) => t.id !== id) }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),
}))
