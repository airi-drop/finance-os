'use client'

import { Category } from '@/types'

interface CategoryGridProps {
  categories: Category[]
  selectedId: string | null
  onSelect: (category: Category) => void
}

export default function CategoryGrid({ categories, selectedId, onSelect }: CategoryGridProps) {
  if (categories.length === 0) {
    return (
      <p className="text-sm text-gray-400 text-center py-4">
        Belum ada kategori
      </p>
    )
  }

  return (
    <div className="grid grid-cols-4 gap-2">
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => onSelect(cat)}
          className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-all min-h-[44px] ${
            selectedId === cat.id
              ? 'bg-green-50 border-2 border-[#16a34a] scale-95'
              : 'bg-gray-50 border-2 border-transparent'
          }`}
        >
          <span className="text-xl">{cat.icon}</span>
          <span className="text-[10px] text-gray-600 text-center leading-tight line-clamp-2">
            {cat.name}
          </span>
        </button>
      ))}
    </div>
  )
}
