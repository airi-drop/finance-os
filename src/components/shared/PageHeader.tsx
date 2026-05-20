interface PageHeaderProps {
  title: string
  subtitle?: string
  rightElement?: React.ReactNode
}

export default function PageHeader({ title, subtitle, rightElement }: PageHeaderProps) {
  return (
    <div className="bg-gradient-to-r from-primary to-primary-dark px-5 pt-8 pb-6 flex items-start justify-between">
      <div>
        <h1 className="text-[1.25rem] font-bold text-white">{title}</h1>
        {subtitle && (
          <p className="text-[0.75rem] text-white/70 mt-0.5">{subtitle}</p>
        )}
      </div>
      {rightElement && <div>{rightElement}</div>}
    </div>
  )
}
