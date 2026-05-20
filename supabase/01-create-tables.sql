-- ============================================
-- BAGIAN 1: BUAT SEMUA TABEL
-- Jalankan ini PERTAMA di Supabase SQL Editor
-- ============================================

-- 1. Tabel user_profiles
-- Menyimpan data profil user (nama, nama usaha, jenis usaha)
CREATE TABLE user_profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  business_type TEXT NOT NULL CHECK (
    business_type IN ('online_seller', 'food_business', 'reseller', 'service', 'fashion_skincare', 'other')
  ),
  onboarding_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel categories
-- Menyimpan kategori pemasukan & pengeluaran (ada default + user bisa tambah sendiri)
CREATE TABLE categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  is_default BOOLEAN DEFAULT FALSE,
  icon TEXT DEFAULT '📦',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel transactions
-- Menyimpan semua transaksi pemasukan & pengeluaran
CREATE TABLE transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount NUMERIC NOT NULL CHECK (amount > 0),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  note TEXT,
  is_personal BOOLEAN DEFAULT FALSE,
  transaction_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel insights
-- Menyimpan insight AI yang di-generate untuk user
CREATE TABLE insights (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  insight_type TEXT NOT NULL CHECK (
    insight_type IN ('cashflow', 'profit', 'expense_warning', 'personal_spending', 'category')
  ),
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabel weekly_reports
-- Menyimpan ringkasan mingguan (di-generate otomatis atau oleh AI)
CREATE TABLE weekly_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  week_start DATE NOT NULL,
  total_income NUMERIC DEFAULT 0,
  total_expense NUMERIC DEFAULT 0,
  profit NUMERIC DEFAULT 0,
  personal_spending_percentage NUMERIC DEFAULT 0,
  top_category TEXT,
  ai_summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index untuk mempercepat query yang sering dipakai
CREATE INDEX idx_transactions_user_date ON transactions(user_id, transaction_date DESC);
CREATE INDEX idx_transactions_user_type ON transactions(user_id, type);
CREATE INDEX idx_categories_user ON categories(user_id);
CREATE INDEX idx_insights_user ON insights(user_id, generated_at DESC);
CREATE INDEX idx_weekly_reports_user ON weekly_reports(user_id, week_start DESC);
