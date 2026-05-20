import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai'

// Server-side only — jangan import file ini di client components

let _model: GenerativeModel | null = null

// Models to try in order (fallback chain)
const MODEL_NAMES = ['gemini-2.5-flash', 'gemini-2.0-flash-lite', 'gemini-2.0-flash']

function getModel(): GenerativeModel {
  if (!_model) {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY belum diset di .env.local')
    }
    const genAI = new GoogleGenerativeAI(apiKey)
    _model = genAI.getGenerativeModel({ model: MODEL_NAMES[0] })
  }
  return _model
}

/**
 * Generate content with fallback models
 * Coba model pertama, kalau 503/404 coba model berikutnya
 */
async function generateWithFallback(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY belum diset')

  const genAI = new GoogleGenerativeAI(apiKey)

  for (const modelName of MODEL_NAMES) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName })
      const result = await model.generateContent(prompt)
      return result.response.text().trim()
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      // 404 = model not found, 503 = unavailable → try next
      if (msg.includes('404') || msg.includes('503') || msg.includes('Service Unavailable')) {
        console.log(`[Gemini] ${modelName} unavailable, trying next...`)
        continue
      }
      // Other errors (429, etc) → throw
      throw err
    }
  }

  throw new Error('All Gemini models unavailable')
}

/**
 * Auto-categorize transaksi berdasarkan catatan/note
 */
export async function categorizeTransaction(
  note: string,
  type: 'income' | 'expense'
): Promise<string> {
  const incomeCategories = 'penjualan, transfer_masuk, refund'
  const expenseCategories = 'bahan_baku, operasional, transport, marketing, gaji, pribadi, lainnya'
  const categories = type === 'income' ? incomeCategories : expenseCategories

  const prompt = `Kamu adalah asisten kategorisasi transaksi untuk UMKM Indonesia.
Berdasarkan catatan transaksi yang diberikan, tentukan kategori yang paling tepat.
Pilihan kategori: ${categories}
Jawab HANYA dengan nama kategori saja dalam huruf kecil, tanpa spasi, tanpa penjelasan tambahan.

Catatan transaksi: "${note}"`

  return generateWithFallback(prompt)
}

/**
 * Generate insights berdasarkan data keuangan
 */
export async function generateInsights(prompt: string): Promise<string> {
  return generateWithFallback(prompt)
}

// Keep getModel export for backward compat
export { getModel }
