import { CloudDownload } from 'lucide-react'

type BrandProps = {
  onClick?: () => void
  compact?: boolean
}

export function Brand({ onClick, compact = false }: BrandProps) {
  const content = (
    <>
      <span
        className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-[#4988ff] to-[#2366f1] text-white shadow-[0_5px_13px_#2366f126]"
        aria-hidden="true"
      >
        <CloudDownload size={20} strokeWidth={2.4} />
      </span>
      <span className="text-[22px] font-extrabold tracking-[-1.2px]">droply</span>
      {!compact && <span className="-ml-2 text-[22px] font-extrabold text-[#2366f1]">.</span>}
    </>
  )

  if (onClick) {
    return (
      <button
        className="inline-flex w-fit items-center gap-2 border-0 bg-transparent p-0 text-inherit"
        type="button"
        onClick={onClick}
      >
        {content}
      </button>
    )
  }

  return <div className="inline-flex w-fit items-center gap-2">{content}</div>
}
