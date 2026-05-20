# Finance OS — Project Context for Claude Code
> Versi 2.0 — Updated sesuai kondisi app saat ini
> Baca file ini sebelum melakukan apapun di project ini.

---

## Tentang Produk

**Nama:** Finance OS
**Deskripsi:** Aplikasi pencatatan keuangan untuk pemilik UMKM Indonesia. Bukan software akuntansi — ini "financial clarity app" yang terasa ringan, friendly, dan tidak menakutkan.

**Filosofi utama:**
- Simplicity first — kalau butuh tutorial panjang, terlalu kompleks
- Mobile first — semua flow optimal di layar 375–430px
- Human language — tidak ada istilah akuntansi
- Actionable — bantu user ambil keputusan, bukan sekadar simpan angka
- Emotional UX — user harus merasa dibantu, bukan dihakimi

---

## Tech Stack (JANGAN GANTI)

```
Framework   : Next.js 14, App Router, TypeScript strict
Styling     : Tailwind CSS + shadcn/ui
Database    : Supabase (PostgreSQL + Auth + Realtime)
AI          : Google Gemini API (gemini-1.5-flash) — server-side only
State       : Zustand
Charts      : Recharts
Hosting     : Vercel
Font        : Inter (Google Fonts, sudah diimport di layout.tsx)
Icons       : lucide-react (stroke-width: 1.8, size: 22px)
```

---

## Design System (WAJIB KONSISTEN)

### Warna — Gunakan ini, JANGAN pakai warna lain
```css
--primary:        #00C48C   /* hijau mint — warna utama */
--primary-dark:   #00A37A   /* hover, gradient end */
--primary-light:  #E6FBF5   /* background muda, highlight */
--danger:         #FF6B6B   /* expense, error, logout */
--danger-light:   #FFF0F0   /* background expense */
--blue:           #4D9EFF   /* profit, info */
--blue-light:     #EFF6FF   /* background profit */
--warning:        #F59E0B   /* peringatan */
--warning-light:  #FFFBEB
--text-primary:   #1A1D1E   /* teks utama */
--text-secondary: #6B7280   /* teks sekunder, label */
--bg:             #F5F7FA   /* background halaman */
--card:           #FFFFFF   /* background card */
--border:         #F0F0F0   /* border subtle */
```

### Gradient Header (dipakai di SEMUA halaman)
```css
background: linear-gradient(135deg, #00C48C 0%, #00A37A 100%);
color: white;
```

### Card Style (standar semua card)
```css
background: white;
border-radius: 20px;
box-shadow: 0 2px 12px rgba(0,0,0,0.06);
padding: 20px;
```

### Typography
```
Angka utama (profit, total)  : 28-32px, weight 700
Angka sekunder (summary)     : clamp(14px, 3.5vw, 18px), weight 700
Label uppercase              : 11px, letter-spacing 0.05em, weight 600, text-secondary
Body                         : 14px, weight 400
Subjudul section             : 16px, weight 600
```

### Spacing & Layout
```
Max width app     : 430px, margin: 0 auto
Padding horizontal: 16px konsisten semua halaman
Gap antar section : 16px
Gap antar card    : 12px
Border radius card: 20px
Border radius pill: 9999px
Min tap target    : 44x44px
```

### Icons (lucide-react)
```
Home/Dashboard  : LayoutDashboard
Transaksi       : ArrowLeftRight
Laporan         : BarChart2
Insight         : Sparkles
Kalkulator      : Calculator
Settings        : Settings
Logout          : LogOut
Notifikasi      : Bell
Edit            : Pencil
Hapus           : Trash2
Tambah          : Plus
Kembali         : ChevronLeft
Export          : Download
```

---

## Komponen Shared yang Sudah Ada

### PageHeader (`/components/shared/PageHeader.tsx`)
Dipakai di SEMUA halaman. Props: `title`, `subtitle?`, `rightElement?`
Style: gradient hijau, teks putih.
**WAJIB dipakai di setiap halaman baru.**

### LoadingSkeleton (`/components/shared/LoadingSkeleton.tsx`)
Animasi pulse abu. Dipakai saat data loading.

### Navbar (`/components/shared/Navbar.tsx`)
Bottom navigation fixed. 5 menu: Home, Transaksi, Laporan, Insight, Kalkulator.
Height 64px, background putih, border-top subtle.
Active: #00C48C. Inactive: #9CA3AF.

### QuickInputModal (`/components/transactions/QuickInputModal.tsx`)
Bottom sheet untuk input transaksi.
Dipanggil dari FAB button di dashboard dan transaksi.

---

## Aturan Coding (WAJIB)

### TypeScript
- Selalu gunakan TypeScript strict
- Tidak boleh ada `any` type kecuali terpaksa + komentar alasan
- Semua interface ada di `/types/index.ts`

### Komponen
- Server component by default
- `"use client"` hanya jika butuh interaktivitas
- Nama file komponen: PascalCase
- Nama file utility/hook: camelCase

### API Routes
- Semua logic AI (Gemini) HANYA di `/app/api/`
- Selalu validasi input sebelum proses
- Return konsisten: `{ success: true, data: ... }` atau `{ success: false, error: ... }`
- Semua error di-catch, jangan biarkan API crash

### Supabase
- `createServerComponentClient` untuk server components
- `createClientComponentClient` untuk client components
- Selalu cek session sebelum query
- Jangan bypass RLS dengan service role key di client

### Gemini AI
- Rate limit: jangan panggil lebih dari 1x per 6 jam per user
- Selalu ada cooldown check sebelum generate
- Handle error gracefully — app tetap jalan kalau AI gagal
- Tidak boleh ada GEMINI_API_KEY di client-side

---

## Bahasa & Tone

### Gunakan
- "pemasukan" / "uang masuk"
- "pengeluaran" / "uang keluar"
- "untung" / "laba" / "profit"
- "modal" / "kas usaha"
- Bahasa Indonesia casual — "kamu", bukan "Anda"
- Tone friendly, seperti teman bisnis

### Dilarang
- "debit" / "kredit" / "ledger"
- "chart of account" / "jurnal" / "neraca"
- Bahasa yang menghakimi atau menakutkan

### Pesan Error (bahasa Indonesia)
```typescript
const ERROR_MESSAGES = {
  network: 'Koneksi bermasalah. Cek internet kamu ya.',
  auth: 'Sesi kamu sudah habis. Login ulang dulu.',
  notFound: 'Data tidak ditemukan.',
  generic: 'Ada yang salah nih. Coba lagi ya.',
  saving: 'Gagal menyimpan. Coba lagi ya.',
}
```

---

## Rumus Bisnis (KONSISTEN, JANGAN UBAH)

```
Estimasi Profit         = Total Pemasukan - Total Pengeluaran Bisnis
                          (Pengeluaran Bisnis = expense, is_personal = false)

Personal Spending %     = Total Pengeluaran Pribadi / Total Semua Pengeluaran * 100

Margin Produk           = (Harga Jual - HPP) / Harga Jual * 100

Health Status:
  Sehat                 = Profit Margin > 20%
  Perlu Perhatian       = Profit Margin 0–20%
  Kritis                = Profit Margin < 0%

Personal Warning        = Tampil jika Personal Spending % > 20%
```

---

## Format Rupiah

```typescript
// Selalu gunakan dari /lib/utils.ts
formatRupiah(150000)    // → "Rp 150.000"
formatRupiah(1500000)   // → "Rp 1.500.000"
formatRupiah(0)         // → "Rp 0"
```

---

## Kategori Default

### Income
| Nama | Icon |
|------|------|
| Penjualan | 💰 |
| Transfer Masuk | 💸 |
| Refund | 🔄 |

### Expense
| Nama | Icon |
|------|------|
| Bahan Baku | 🛒 |
| Operasional | ⚙️ |
| Transport | 🚗 |
| Marketing | 📣 |
| Gaji | 👥 |
| Pribadi | 👤 |
| Lainnya | 📦 |

---

## Struktur Folder (kondisi sekarang)

```
/finance-os
├── CLAUDE.md
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx              ✅ selesai
│   │   └── register/page.tsx           ✅ selesai
│   ├── onboarding/page.tsx             ✅ selesai
│   ├── dashboard/page.tsx              ✅ selesai
│   ├── transactions/page.tsx           ✅ selesai
│   ├── calculator/page.tsx             ✅ selesai
│   ├── reports/page.tsx                ✅ selesai (perlu tab harian/bulanan)
│   ├── insights/page.tsx               ✅ selesai
│   ├── settings/page.tsx               🔨 sedang dikerjakan
│   └── api/
│       ├── transactions/route.ts       ✅ selesai
│       └── ai/
│           ├── categorize/route.ts     ✅ selesai
│           ├── insights/route.ts       ✅ selesai (ada rate limit protection)
│           └── weekly-summary/route.ts ✅ selesai
├── components/
│   ├── ui/                             ✅ shadcn components
│   ├── shared/
│   │   ├── PageHeader.tsx              ✅ gradient hijau, teks putih
│   │   ├── Navbar.tsx                  ✅ 5 menu, lucide icons
│   │   └── LoadingSkeleton.tsx         ✅ selesai
│   ├── dashboard/
│   │   ├── HealthStatusCard.tsx        ✅ selesai
│   │   ├── SummaryCards.tsx            ✅ selesai
│   │   ├── CashflowChart.tsx           ✅ selesai
│   │   └── InsightCard.tsx             ✅ selesai
│   └── transactions/
│       ├── QuickInputModal.tsx         ✅ selesai
│       ├── TransactionList.tsx         ✅ selesai
│       └── CategoryGrid.tsx            ✅ selesai
├── hooks/
│   ├── useAuth.ts                      ✅ selesai
│   ├── useTransactions.ts              ✅ selesai
│   └── useInsights.ts                  ✅ selesai
├── lib/
│   ├── supabase.ts                     ✅ selesai
│   ├── gemini.ts                       ✅ selesai
│   └── utils.ts                        ✅ selesai
├── stores/
│   ├── authStore.ts                    ✅ selesai
│   └── transactionStore.ts             ✅ selesai
├── types/
│   └── index.ts                        ✅ selesai
└── middleware.ts                       ✅ selesai
```

---

## Fitur Status & Roadmap

### Sudah Jadi ✅
- Auth (login, register, onboarding)
- Input transaksi dengan kategori + AI auto-categorize
- Dashboard (health status, summary, chart, insights, transaksi terbaru)
- Halaman transaksi lengkap
- AI insights (dengan rate limit protection)
- Laporan mingguan
- Kalkulator HPP basic
- Bottom navigation
- Redesign UI (gradient header, card style, warna #00C48C)

### Sedang Dikerjakan 🔨
- Halaman settings (profile, preferensi, logout, export CSV)
- Laporan harian & bulanan (tab di halaman reports)

### Belum Dikerjakan ⬜ (urutan prioritas)
1. Export CSV transaksi & laporan bulanan
2. AI insights auto-generate yang reliable
3. Personal spending dashboard yang proper
4. Simpan produk di kalkulator HPP
5. Recurring transaction (transaksi berulang)
6. Share laporan ke WA/IG Story
7. Notifikasi harian in-app
8. Deploy ke Vercel

---

## Empty States Standard

```
[emoji besar]
[teks singkat friendly]
[tombol CTA jika relevan]

Contoh:
😴 Belum ada transaksi hari ini.
Yuk catat yang pertama!
[Catat Sekarang]
```

---

## Loading States Standard

- Skeleton (animate-pulse) untuk konten dengan layout tetap (cards, list)
- Spinner hanya untuk aksi (save, generate, export)

---

## Contoh Data Realistis UMKM Indonesia

**Income:**
- "Orderan Shopee 12 pcs hijab" → penjualan → Rp 360.000
- "Transfer masuk dari reseller Bandung" → transfer_masuk → Rp 1.200.000
- "Grabfood order siang" → penjualan → Rp 85.000

**Expense:**
- "Beli ayam 3kg untuk stok" → bahan_baku → Rp 120.000
- "Top up saldo Shopee Ads" → marketing → Rp 200.000
- "Bayar listrik warung" → operasional → Rp 180.000
- "Jajan anak di mall" → pribadi, is_personal: true → Rp 75.000

**AI Insight contoh:**
- "Pengeluaran bahan baku minggu ini naik 23%. Coba cek apakah ada pembelian yang bisa digabung."
- "Margin kamu turun tipis karena biaya transport ikut naik. Pertimbangkan minimum order untuk pengiriman."
