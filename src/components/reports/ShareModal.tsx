'use client'

import { useState, useRef, useCallback } from 'react'
import html2canvas from 'html2canvas'
import ShareableReport from './ShareableReport'
import { HealthStatus } from '@/types'
import { formatRupiah } from '@/lib/utils'
import { X, Download, Share2 } from 'lucide-react'

interface ShareModalProps {
  isOpen: boolean
  onClose: () => void
  businessName: string
  income: number
  expense: number
  profit: number
  healthStatus: HealthStatus
  insight: string
  periodLabel: string
}

export default function ShareModal({
  isOpen,
  onClose,
  businessName,
  income,
  expense,
  profit,
  healthStatus,
  insight,
  periodLabel,
}: ShareModalProps) {
  const reportRef = useRef<HTMLDivElement>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)

  const generateImage = useCallback(async () => {
    if (!reportRef.current) return
    setIsGenerating(true)

    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 1,
        useCORS: true,
        backgroundColor: null,
        width: 1080,
        height: 1080,
      })
      const url = canvas.toDataURL('image/png')
      setImageUrl(url)
    } catch (error) {
      console.error('[ShareModal] html2canvas error:', error)
    } finally {
      setIsGenerating(false)
    }
  }, [])

  // Generate image when modal opens
  const handleRef = useCallback((node: HTMLDivElement | null) => {
    if (node && isOpen && !imageUrl) {
      // Small delay to ensure DOM is ready
      setTimeout(generateImage, 100)
    }
  }, [isOpen, imageUrl, generateImage])

  function handleDownload() {
    if (!imageUrl) return
    const a = document.createElement('a')
    a.href = imageUrl
    a.download = `laporan-${businessName.toLowerCase().replace(/\s+/g, '-')}-${periodLabel.replace(/\s+/g, '-')}.png`
    a.click()
  }

  function handleShareWhatsApp() {
    const statusLabel = healthStatus === 'sehat' ? 'Bisnis Sehat ✅' : healthStatus === 'hati-hati' ? 'Perlu Perhatian ⚠️' : 'Cashflow Kritis 🚨'
    const text = `Laporan usaha minggu ini *${businessName}* 📊

💰 Pemasukan: ${formatRupiah(income)}
💸 Pengeluaran: ${formatRupiah(expense)}
📈 Profit: ${formatRupiah(profit)}

Status: ${statusLabel}

_Dibuat dengan Finance OS_`

    const encoded = encodeURIComponent(text)
    window.open(`https://wa.me/?text=${encoded}`, '_blank')
  }

  if (!isOpen) return null

  return (
    <>
      {/* Hidden report for html2canvas */}
      <div ref={handleRef} style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1 }}>
        <ShareableReport
          ref={reportRef}
          businessName={businessName}
          income={income}
          expense={expense}
          profit={profit}
          healthStatus={healthStatus}
          insight={insight}
          periodLabel={periodLabel}
        />
      </div>

      {/* Modal */}
      <div className="fixed inset-0 z-[60] flex items-end justify-center">
        <div className="absolute inset-0 bg-black/50" onClick={onClose} />
        <div className="relative w-full max-w-[430px] bg-white rounded-t-3xl p-5 pb-8 animate-in slide-in-from-bottom duration-300">
          {/* Handle */}
          <div className="flex justify-center mb-4">
            <div className="w-12 h-1.5 bg-gray-200 rounded-full" />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[1rem] font-bold text-[#1A1D1E]">Bagikan Laporan</h3>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-surface-bg">
              <X size={16} className="text-[#6B7280]" />
            </button>
          </div>

          {/* Preview */}
          <div className="bg-surface-bg rounded-2xl p-3 mb-5">
            {isGenerating ? (
              <div className="h-48 flex items-center justify-center">
                <p className="text-[0.8125rem] text-[#6B7280]">⏳ Membuat gambar...</p>
              </div>
            ) : imageUrl ? (
              <img
                src={imageUrl}
                alt="Preview laporan"
                className="w-full rounded-xl"
                style={{ aspectRatio: '1/1', objectFit: 'cover' }}
              />
            ) : (
              <div className="h-48 flex items-center justify-center">
                <p className="text-[0.8125rem] text-[#6B7280]">Gagal membuat gambar</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={handleDownload}
              disabled={!imageUrl}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-primary to-primary-dark text-white font-semibold rounded-2xl text-[0.875rem] disabled:opacity-50 shadow-lg shadow-primary/20"
            >
              <Download size={18} />
              Simpan Gambar
            </button>
            <button
              onClick={handleShareWhatsApp}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#25D366] text-white font-semibold rounded-2xl text-[0.875rem] shadow-lg shadow-[#25D366]/20"
            >
              <Share2 size={18} />
              Bagikan ke WhatsApp
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
