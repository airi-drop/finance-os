'use client'

import { useState, useCallback } from 'react'
import { Transaction } from '@/types'

interface AddTransactionData {
  type: 'income' | 'expense'
  amount: number
  category_id: string
  note?: string
  is_personal?: boolean
  transaction_date?: string
}

interface TodaySummary {
  income: number
  expense: number
  profit: number
}

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchTransactions = useCallback(async (params?: {
    startDate?: string
    endDate?: string
    limit?: number
  }) => {
    setIsLoading(true)
    setError(null)

    try {
      const searchParams = new URLSearchParams()
      if (params?.startDate) searchParams.set('startDate', params.startDate)
      if (params?.endDate) searchParams.set('endDate', params.endDate)
      if (params?.limit) searchParams.set('limit', params.limit.toString())

      const res = await fetch(`/api/transactions?${searchParams.toString()}`)
      const json = await res.json()

      if (!json.success) {
        setError(json.error)
        return
      }

      setTransactions(json.data)
    } catch {
      setError('Koneksi bermasalah. Cek internet kamu ya.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  const addTransaction = useCallback(async (data: AddTransactionData): Promise<Transaction | null> => {
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()

      if (!json.success) {
        setError(json.error)
        return null
      }

      // Tambahkan ke list yang sudah ada
      setTransactions((prev) => [json.data, ...prev])
      return json.data
    } catch {
      setError('Koneksi bermasalah. Cek internet kamu ya.')
      return null
    }
  }, [])

  const deleteTransaction = useCallback(async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/transactions?id=${id}`, {
        method: 'DELETE',
      })
      const json = await res.json()

      if (!json.success) {
        setError(json.error)
        return false
      }

      // Hapus dari list
      setTransactions((prev) => prev.filter((t) => t.id !== id))
      return true
    } catch {
      setError('Koneksi bermasalah. Cek internet kamu ya.')
      return false
    }
  }, [])

  const getTodaySummary = useCallback((): TodaySummary => {
    const today = new Date().toISOString().split('T')[0]
    const todayTransactions = transactions.filter(
      (t) => t.transaction_date === today
    )

    const income = todayTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + Number(t.amount), 0)

    const expense = todayTransactions
      .filter((t) => t.type === 'expense' && !t.is_personal)
      .reduce((sum, t) => sum + Number(t.amount), 0)

    return {
      income,
      expense,
      profit: income - expense,
    }
  }, [transactions])

  return {
    transactions,
    isLoading,
    error,
    fetchTransactions,
    addTransaction,
    deleteTransaction,
    getTodaySummary,
  }
}
