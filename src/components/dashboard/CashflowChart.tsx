'use client'

import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { formatRupiah } from '@/lib/utils'

interface CashflowChartProps {
  data: Array<{ date: string; income: number; expense: number }>
}

export default function CashflowChart({ data }: CashflowChartProps) {
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

  const chartData = data.map((item) => {
    const date = new Date(item.date + 'T00:00:00')
    return { ...item, label: dayNames[date.getDay()] }
  })

  if (data.length === 0 || data.every((d) => d.income === 0 && d.expense === 0)) {
    return (
      <div className="bg-white rounded-3xl shadow-card p-5 mx-4">
        <h3 className="text-[13px] font-bold text-[#1A1D1E] mb-4">Arus Kas 7 Hari</h3>
        <div className="h-32 flex flex-col items-center justify-center">
          <span className="text-3xl mb-2">📊</span>
          <p className="text-[13px] text-[#6B7280]">Belum ada data periode ini</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-3xl shadow-card p-5 mx-4">
      <h3 className="text-[13px] font-bold text-[#1A1D1E] mb-4">Arus Kas 7 Hari</h3>
      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={chartData} barGap={3} barSize={10}>
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9CA3AF' }} />
          <YAxis hide />
          <Tooltip
            formatter={(value) => formatRupiah(Number(value))}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.1)', fontSize: '11px', padding: '8px 12px' }}
          />
          <Bar dataKey="income" fill="#00C48C" radius={[5, 5, 5, 5]} name="Masuk" />
          <Bar dataKey="expense" fill="#FF6B6B" radius={[5, 5, 5, 5]} name="Keluar" />
        </BarChart>
      </ResponsiveContainer>
      <div className="flex justify-center gap-5 mt-3">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-primary" />
          <span className="text-[10px] text-[#6B7280] font-medium">Masuk</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-accent" />
          <span className="text-[10px] text-[#6B7280] font-medium">Keluar</span>
        </div>
      </div>
    </div>
  )
}
