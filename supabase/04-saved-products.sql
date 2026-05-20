-- ============================================
-- BAGIAN 4: TABEL SAVED PRODUCTS
-- Jalankan di Supabase SQL Editor
-- ============================================

CREATE TABLE IF NOT EXISTS saved_products (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users NOT NULL,
  name text NOT NULL,
  modal numeric NOT NULL,
  biaya_tambahan numeric DEFAULT 0,
  harga_jual numeric NOT NULL,
  target_margin numeric DEFAULT 30,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE saved_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own products" ON saved_products
  FOR ALL USING (auth.uid() = user_id);

-- Juga tambahkan kolom last_insight_generated jika belum ada
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS last_insight_generated timestamptz;
