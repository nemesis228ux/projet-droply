import { useState } from 'react'
import { ArrowRight, Clock3, Info, ShieldCheck } from 'lucide-react'
import { HistoryItem } from '../components/history/HistoryItem'
import { UrlEntryForm } from '../components/UrlEntryForm'
import { mockHistory } from '../data/mockHistory'

type DashboardPageProps = {
  url: string
  onUrlChange: (value: string) => void
}

export function DashboardPage({ url, onUrlChange }: DashboardPageProps) {
  const [showPreview, setShowPreview] = useState(false)

  return (
    <div>
      <header className="mb-5">
        <span className="text-[9px] font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
          VOTRE ESPACE
        </span>
        <h1 className="mt-2 text-[24px] font-bold leading-tight tracking-[-1px] text-[#192338] dark:text-[#edf2fb] min-[651px]:text-[clamp(24px,3vw,31px)]">
          On commence par un lien ?
        </h1>
        <p className="mt-2 text-[11px] leading-relaxed text-[#748197] dark:text-[#a0aec2] min-[651px]:text-xs">
          Collez l’adresse d’un contenu que vous êtes autorisé à récupérer.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-[11px] min-[651px]:grid-cols-[minmax(0,1.2fr)_minmax(235px,0.8fr)] min-[981px]:grid-cols-[minmax(0,1.45fr)_minmax(260px,0.85fr)] min-[981px]:gap-[15px]">
        <div className="relative overflow-hidden rounded-[13px] border border-[#e8edf4] bg-white p-[19px] shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:p-6">
          <div className="pointer-events-none absolute -right-[90px] -top-[90px] size-[210px] rounded-full bg-[#edf4ff] dark:bg-[#202e49]" />
          <span className="relative text-[9px] font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
            NOUVELLE OPÉRATION
          </span>
          <h2 className="relative mt-2 text-xl font-bold tracking-[-0.55px] text-[#192338] dark:text-[#edf2fb]">
            Collez votre lien
          </h2>
          <p className="relative mb-[19px] mt-[7px] text-[11px] leading-relaxed text-[#748197] dark:text-[#a0aec2]">
            Droply affichera les options disponibles pour cette source.
          </p>
          <UrlEntryForm
            value={url}
            onChange={(value) => {
              onUrlChange(value)
              setShowPreview(false)
            }}
            onSubmit={() => setShowPreview(true)}
            submitLabel="Analyser le lien"
          />
          <div className="mt-3.5 flex items-center gap-[7px] text-[9px] text-[#748197] dark:text-[#a0aec2]">
            <ShieldCheck className="text-[#19946a]" size={16} />
            <span>Votre historique n’est pas transmis au serveur.</span>
          </div>
        </div>

        <aside className="rounded-[13px] border border-[#e8edf4] bg-white p-4 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:p-[21px]">
          <span className="mb-[15px] grid size-[34px] place-items-center rounded-[10px] bg-[#2366f1]/10 text-[#2366f1] dark:text-[#78a5ff]">
            <Clock3 size={19} />
          </span>
          <span className="text-[9px] font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
            COMMENT ÇA MARCHE
          </span>
          <h2 className="mt-2 text-base font-bold tracking-[-0.55px] text-[#192338] dark:text-[#edf2fb]">
            Simple, du début à la fin.
          </h2>
          <ol className="my-[13px] grid gap-2.5 p-0 min-[651px]:my-[18px] min-[651px]:gap-[14px]">
            {[
              'Collez un lien compatible',
              'Choisissez un format disponible',
              'Récupérez le fichier sur votre appareil',
            ].map((step, index) => (
              <li className="flex items-center gap-[9px] text-[10px] leading-relaxed text-[#748197] dark:text-[#a0aec2]" key={step}>
                <span className="grid size-[23px] shrink-0 place-items-center rounded-[7px] bg-[#2366f1]/10 text-[9px] font-extrabold text-[#2366f1] dark:text-[#8eb0ff]">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="flex items-center gap-[7px] rounded-lg bg-[#fff8e9] p-[9px] text-[9px] text-[#8a6924] dark:bg-[#3a3221] dark:text-[#e6ca82]">
            <Info size={15} className="shrink-0" /> Uniquement pour les contenus autorisés.
          </p>
        </aside>
      </section>

      {showPreview && (
        <div className="mt-3.5 flex items-center gap-[11px] rounded-[10px] border border-[#ccebdc] bg-[#f5fcf8] p-[13px] dark:border-[#24523f] dark:bg-[#1c302a]" role="status">
          <span className="grid size-[30px] shrink-0 place-items-center rounded-[9px] bg-[#dff5e9] text-[#16835d]">
            <ArrowRight size={17} />
          </span>
          <div>
            <strong className="text-[10px] text-[#192338] dark:text-[#edf2fb]">Votre lien est prêt</strong>
            <p className="mt-1 text-[9px] leading-relaxed text-[#748197] dark:text-[#a0aec2]">
              L’analyse réelle sera connectée dans une prochaine étape du projet.
            </p>
          </div>
          <span className="ml-auto rounded-full bg-[#f7f9fc] px-2 py-1 text-[8px] font-semibold text-[#748197] dark:bg-[#111724] dark:text-[#a0aec2] max-[650px]:hidden">
            Aperçu
          </span>
        </div>
      )}

      <section className="mt-[22px] min-[651px]:mt-[27px]">
        <div className="mb-2.5 flex items-end justify-between">
          <div>
            <span className="text-[9px] font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
              POUR REPRENDRE
            </span>
            <h2 className="mt-1 text-base font-bold text-[#192338] dark:text-[#edf2fb]">
              Activité récente
            </h2>
          </div>
          <span className="rounded-full bg-[#f7f9fc] px-2 py-1 text-[8px] font-semibold text-[#748197] dark:bg-[#171f2e] dark:text-[#a0aec2]">
            Exemples
          </span>
        </div>
        <div className="overflow-hidden rounded-[13px] border border-[#e8edf4] bg-white px-[11px] shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:px-[17px]">
          {mockHistory.slice(0, 2).map((entry) => (
            <HistoryItem entry={entry} key={entry.id} />
          ))}
        </div>
      </section>
    </div>
  )
}
