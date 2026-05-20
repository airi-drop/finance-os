export type BusinessType =
  | 'online_seller'
  | 'food_business'
  | 'reseller'
  | 'service'
  | 'fashion_skincare'
  | 'other'

export type TransactionType = 'income' | 'expense'

export type InsightType =
  | 'cashflow'
  | 'profit'
  | 'expense_warning'
  | 'personal_spending'
  | 'category'

export type HealthStatus = 'sehat' | 'hati-hati' | 'kritis'

export interface UserProfile {
  id: string
  name: string
  business_name: string
  business_type: BusinessType
  onboarding_completed: boolean
  created_at: string
}

export interface Category {
  id: string
  user_id: string
  name: string
  type: TransactionType
  is_default: boolean
  icon: string
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: TransactionType
  amount: number
  category_id: string
  category?: Category
  note: string | null
  is_personal: boolean
  transaction_date: string
  created_at: string
}

export interface Insight {
  id: string
  user_id: string
  insight_type: InsightType
  content: string
  is_read: boolean
  generated_at: string
}

export interface WeeklyReport {
  id: string
  user_id: string
  week_start: string
  total_income: number
  total_expense: number
  profit: number
  personal_spending_percentage: number
  top_category: string
  ai_summary: string
  created_at: string
}
