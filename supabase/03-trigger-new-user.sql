-- ============================================
-- BAGIAN 3: TRIGGER UNTUK USER BARU
-- Jalankan ini KETIGA di Supabase SQL Editor
-- ============================================
-- Setiap kali user baru register, trigger ini otomatis:
-- 1. Buat profil kosong di user_profiles
-- 2. Insert kategori default (3 income + 7 expense)

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- 1. Buat profil user baru
  INSERT INTO user_profiles (id, name, business_name, business_type)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'business_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'business_type', 'other')
  );

  -- 2. Insert kategori default — INCOME
  INSERT INTO categories (user_id, name, type, is_default, icon) VALUES
    (NEW.id, 'Penjualan', 'income', TRUE, '💰'),
    (NEW.id, 'Transfer Masuk', 'income', TRUE, '💸'),
    (NEW.id, 'Refund', 'income', TRUE, '🔄');

  -- 3. Insert kategori default — EXPENSE
  INSERT INTO categories (user_id, name, type, is_default, icon) VALUES
    (NEW.id, 'Bahan Baku', 'expense', TRUE, '🛒'),
    (NEW.id, 'Operasional', 'expense', TRUE, '⚙️'),
    (NEW.id, 'Transport', 'expense', TRUE, '🚗'),
    (NEW.id, 'Marketing', 'expense', TRUE, '📣'),
    (NEW.id, 'Gaji', 'expense', TRUE, '👥'),
    (NEW.id, 'Pribadi', 'expense', TRUE, '👤'),
    (NEW.id, 'Lainnya', 'expense', TRUE, '📦');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Pasang trigger di auth.users — jalan setiap ada user baru
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();
