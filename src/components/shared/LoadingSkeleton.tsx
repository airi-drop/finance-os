interface LoadingSkeletonProps {
  type?: 'dashboard' | 'list' | 'cards'
}

export default function LoadingSkeleton({ type = 'dashboard' }: LoadingSkeletonProps) {
  if (type === 'list') {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="animate-pulse flex items-center gap-3 p-3 bg-white rounded-xl">
            <div className="w-10 h-10 bg-gray-200 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 bg-gray-200 rounded w-1/3" />
              <div className="h-2 bg-gray-200 rounded w-1/2" />
            </div>
            <div className="h-4 bg-gray-200 rounded w-20" />
          </div>
        ))}
      </div>
    )
  }

  if (type === 'cards') {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="animate-pulse bg-white rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gray-200 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-gray-200 rounded w-full" />
                <div className="h-3 bg-gray-200 rounded w-2/3" />
                <div className="h-2 bg-gray-200 rounded w-1/4" />
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  // Dashboard skeleton
  return (
    <div className="animate-pulse space-y-4 px-4 pt-6">
      <div className="h-5 bg-gray-200 rounded w-2/3" />
      <div className="h-3 bg-gray-200 rounded w-1/3" />
      <div className="h-24 bg-gray-200 rounded-2xl" />
      <div className="flex gap-3">
        <div className="h-20 bg-gray-200 rounded-2xl flex-1" />
        <div className="h-20 bg-gray-200 rounded-2xl flex-1" />
        <div className="h-20 bg-gray-200 rounded-2xl flex-1" />
      </div>
      <div className="h-44 bg-gray-200 rounded-2xl" />
      <div className="h-14 bg-gray-200 rounded-2xl" />
      <div className="h-14 bg-gray-200 rounded-2xl" />
    </div>
  )
}
