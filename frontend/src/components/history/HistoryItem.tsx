import { Check, FileVideo2 } from 'lucide-react'
import type { HistoryEntry } from '../../types/app'

type HistoryItemProps = {
  entry: HistoryEntry
}

const accentClasses = {
  blue: 'bg-[#ebf2ff] text-[#3273e8]',
  violet: 'bg-[#f2edff] text-[#8056d9]',
  green: 'bg-[#e6f7ef] text-[#178a64]',
}

export function HistoryItem({ entry }: Readonly<HistoryItemProps>) {
  return (
    <article className="grid min-h-16.25 grid-cols-[36px_minmax(90px,1fr)_auto_minmax(95px,auto)_20px] items-center gap-2.75 border-b border-[#e8edf4] last:border-0 dark:border-[#2b374a] max-[980px]:grid-cols-[36px_minmax(75px,1fr)_auto_20px] max-[650px]:min-h-15.5 max-[650px]:grid-cols-[33px_minmax(70px,1fr)_18px] max-[650px]:gap-2">
      <span
        className={`grid size-8.5 place-items-center rounded-[9px] max-[650px]:size-7.75 ${accentClasses[entry.accent]}`}
        aria-hidden="true"
      >
        <FileVideo2 size={19} />
      </span>
      <span className="grid min-w-0 gap-1">
        <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-base font-semibold text-[#192338] dark:text-[#edf2fb]">
          {entry.title}
        </strong>
        <span className="text-base text-[#748197] dark:text-[#a0aec2]">{entry.source}</span>
      </span>
      <span className="whitespace-nowrap rounded border border-[#e8edf4] px-1.5 py-1 text-base text-[#748197] dark:border-[#2b374a] dark:text-[#a0aec2] max-[650px]:hidden">
        {entry.format}
      </span>
      <span className="whitespace-nowrap text-base text-[#748197] dark:text-[#a0aec2] max-[980px]:hidden">
        {entry.date}
      </span>
      <Check className="text-[#1c9a6d] max-[650px]:w-4" size={18} aria-label="Terminé" />
    </article>
  )
}
