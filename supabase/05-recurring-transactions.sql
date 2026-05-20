-- ============================================
-- BAGIAN 5: RECURRING TRANSACTIONS
-- Jalankan di Supabase SQL Editor
-- ============================================

CREATE TABLE IF NOT EXISTS recurring_transactions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users NOT NULL,
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  amount numeric NOT NULL,
  category_id uuid REFERENCES categories,
  note text,
  is_personal boolean DEFAULT false,
  frequency text NOT NULL CHECK (frequency IN ('weekly', 'monthly')),
  day_of_month integer,
  day_of_week integer,
  is_active boolean DEFAULT true,
  last_generated date,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE recurring_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own recurring" ON recurring_transactions
  FOR ALL USING (auth.uid() = user_id);
