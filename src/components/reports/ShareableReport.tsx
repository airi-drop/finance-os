'use client'

import { forwardRef } from 'react'
import { HealthStatus } from '@/types'

interface ShareableReportProps {
  businessName: string
  income: number
  expense: number
  profit: number
  healthStatus: HealthStatus
  insight: string
  periodLabel: string
}

function formatRp(amount: number): string {
  return 'Rp ' + amount.toLocaleString('id-ID')
}

const ShareableReport = forwardRef<HTMLDivElement, ShareableReportProps>(
  ({ businessName, income, expense, profit, healthStatus, insight, periodLabel }, ref) => {
    const statusConfig = {
      sehat: { label: 'Bisnis Sehat ✅', color: '#FFFFFF' },
      'hati-hati': { label: 'Perlu Perhatian ⚠️', color: '#FEF3C7' },
      kritis: { label: 'Cashflow Kritis 🚨', color: '#FEE2E2' },
    }
    const status = statusConfig[healthStatus]

    return (
      <div
        ref={ref}
        style={{
          width: '1080px',
          height: '1080px',
          background: 'linear-gradient(135deg, #00C48C 0%, #00A37A 50%, #008F6B 100%)',
          padding: '80px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          fontFamily: 'Inter, system-ui, sans-serif',
          position: 'absolute',
          left: '-9999px',
          top: '0',
        }}
      >
        {/* Header */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ width: '48px', height: '48px', background: 'rgba(255,255,255,0.2)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>
              💰
            </div>
            <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: '20px', fontWeight: 600 }}>Finance OS</span>
          </div>
          <h1 style={{ color: '#FFFFFF', fontSize: '48px', fontWeight: 700, margin: '0 0 8px 0' }}>
            Laporan Minggu Ini 📊
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '24px', fontWeight: 500, margin: 0 }}>
            {businessName}
          </p>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '18px', margin: '4px 0 0 0' }}>
            {periodLabel}
          </p>
        </div>

        {/* Numbers */}
        <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: '32px', padding: '48px', backdropFilter: 'blur(10px)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px' }}>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '16px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 8px 0' }}>Pemasukan</p>
              <p style={{ color: '#FFFFFF', fontSize: '36px', fontWeight: 700, margin: 0 }}>{formatRp(income)}</p>
            </div>
            <div style={{ textAlign: 'center', flex: 1 }}>
              <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '16px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 8px 0' }}>Pengeluaran</p>
              <p style={{ color: '#FFFFFF', fontSize: '36px', fontWeight: 700, margin: 0 }}>{formatRp(expense)}</p>
            </div>
          </div>
          <div style={{ textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: '24px' }}>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '16px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 8px 0' }}>Profit</p>
            <p style={{ color: '#FFFFFF', fontSize: '52px', fontWeight: 700, margin: 0 }}>{formatRp(profit)}</p>
          </div>
        </div>

        {/* Status + Insight */}
        <div>
          <div style={{ display: 'inline-block', background: status.color, borderRadius: '16px', padding: '12px 24px', marginBottom: '20px' }}>
            <span style={{ fontSize: '22px', fontWeight: 700, color: '#1A1D1E' }}>{status.label}</span>
          </div>
          {insight && (
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: '20px', lineHeight: 1.5, margin: '0 0 24px 0', fontStyle: 'italic' }}>
              &ldquo;{insight}&rdquo;
            </p>
          )}
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '16px', margin: 0 }}>
            Dibuat dengan Finance OS
          </p>
        </div>
      </div>
    )
  }
)

ShareableReport.displayName = 'ShareableReport'
export default ShareableReport
