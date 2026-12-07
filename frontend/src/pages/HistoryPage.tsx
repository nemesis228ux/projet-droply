import { Info, ListVideo } from 'lucide-react'
import { HistoryItem } from '../components/history/HistoryItem'
import { mockHistory } from '../data/mockHistory'

export function HistoryPage() {
  return (
    <section className="grid gap-[14px]">
      <header className="mb-[5px]">
        <span className="text-[9px] font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
          VOTRE ACTIVITÉ
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-[-1px] text-[#192338] dark:text-[#edf2fb]">
          Historique
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#748197] dark:text-[#a0aec2]">
          Retrouvez les opérations récentes sur cet appareil.
        </p>
      </header>

      <div className="flex items-center gap-[11px] rounded-[11px] border border-[#e8edf4] bg-white p-3.5 dark:border-[#2b374a] dark:bg-[#171f2e] max-[650px]:flex-wrap max-[650px]:p-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#2366f1]/10 text-[#2366f1] dark:text-[#78a5ff]">
          <ListVideo size={20} />
        </span>
        <div>
          <strong className="text-[11px] text-[#192338] dark:text-[#edf2fb]">À portée de main</strong>
          <p className="mt-1 text-[9px] text-[#748197] dark:text-[#a0aec2]">
            Quelques exemples de ce que vous retrouverez ici.
          </p>
        </div>
        <span className="ml-auto rounded-full bg-[#f7f9fc] px-2 py-1 text-[8px] font-semibold text-[#748197] dark:bg-[#111724] dark:text-[#a0aec2] max-[650px]:ml-[47px]">
          Exemples
        </span>
      </div>

      <div className="overflow-hidden rounded-[13px] border border-[#e8edf4] bg-white px-[10px] dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:px-[17px]">
        {mockHistory.map((entry) => (
          <HistoryItem entry={entry} key={entry.id} />
        ))}
      </div>

      <div className="flex items-start gap-[9px] rounded-[9px] border border-[#2366f1]/20 bg-[#2366f1]/[0.06] px-3.5 py-3 text-[#2366f1]">
        <Info className="mt-px shrink-0" size={17} />
        <p className="text-[9px] leading-relaxed text-[#748197] dark:text-[#a0aec2]">
          Dans la version finale, ces informations resteront dans le navigateur
          de cet appareil. Elles ne seront ni envoyées au serveur ni synchronisées.
        </p>
      </div>
    </section>
  )
}
