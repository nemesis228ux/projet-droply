import { Moon, ShieldCheck, Sun } from 'lucide-react'
import { Button } from '../components/ui/button'
import type { Theme } from '../types/app'

type SettingsPageProps = {
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

export function SettingsPage({ theme, onThemeChange }: SettingsPageProps) {
  return (
    <section className="grid max-w-[780px] gap-[14px]">
      <header className="mb-[5px]">
        <span className="text-[9px] font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
          PERSONNALISATION
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-[-1px] text-[#192338] dark:text-[#edf2fb]">
          Paramètres
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#748197] dark:text-[#a0aec2]">
          Quelques réglages pour adapter Droply à vos habitudes.
        </p>
      </header>

      <section className="rounded-xl border border-[#e8edf4] bg-white p-4 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[561px]:p-[19px]">
        <div>
          <span className="text-[9px] font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
            APPARENCE
          </span>
          <h2 className="mt-[7px] text-[15px] font-bold text-[#192338] dark:text-[#edf2fb]">
            Votre thème
          </h2>
          <p className="mt-[5px] text-[10px] text-[#748197] dark:text-[#a0aec2]">
            Choisissez l’apparence de votre espace.
          </p>
        </div>
        <div className="mt-4 flex gap-2" role="group" aria-label="Choisir le thème">
          <Button
            className={`min-w-[90px] gap-[7px] text-[10px] ${
              theme === 'light'
                ? 'border-[#2366f1] bg-[#2366f1] text-white hover:bg-[#1d56d4]'
                : 'border-[#e8edf4] text-[#192338] dark:border-[#2b374a] dark:text-[#edf2fb]'
            }`}
            type="button"
            variant="outline"
            aria-pressed={theme === 'light'}
            onClick={() => onThemeChange('light')}
          >
            <Sun size={16} /> Clair
          </Button>
          <Button
            className={`min-w-[90px] gap-[7px] text-[10px] ${
              theme === 'dark'
                ? 'border-[#2366f1] bg-[#2366f1] text-white hover:bg-[#1d56d4]'
                : 'border-[#e8edf4] text-[#192338] dark:border-[#2b374a] dark:text-[#edf2fb]'
            }`}
            type="button"
            variant="outline"
            aria-pressed={theme === 'dark'}
            onClick={() => onThemeChange('dark')}
          >
            <Moon size={16} /> Sombre
          </Button>
        </div>
        <p className="mt-2.5 text-[9px] text-[#748197] dark:text-[#a0aec2]">
          Ce réglage est temporaire dans cet aperçu.
        </p>
      </section>

      <section className="rounded-xl border border-[#e8edf4] bg-white p-4 pb-[5px] shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[561px]:p-[19px] min-[561px]:pb-[5px]">
        <div className="mb-2.5">
          <span className="text-[9px] font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
            VIE PRIVÉE
          </span>
          <h2 className="mt-[7px] text-[15px] font-bold text-[#192338] dark:text-[#edf2fb]">
            Vos données restent les vôtres.
          </h2>
        </div>
        <div className="flex items-start gap-[11px] border-t border-[#e8edf4] py-[13px] dark:border-[#2b374a]">
          <span className="grid size-[33px] shrink-0 place-items-center rounded-[9px] bg-[#2366f1]/10 text-[#2366f1] dark:text-[#78a5ff]">
            <ShieldCheck size={19} />
          </span>
          <div>
            <strong className="text-[10px] text-[#192338] dark:text-[#edf2fb]">
              Historique local
            </strong>
            <p className="mt-1 text-[9px] leading-relaxed text-[#748197] dark:text-[#a0aec2]">
              Vos opérations restent sur cet appareil et ne sont pas envoyées à l’API.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-[11px] border-t border-[#e8edf4] py-[13px] dark:border-[#2b374a]">
          <span className="grid size-[33px] shrink-0 place-items-center rounded-[9px] bg-[#2366f1]/10 text-[#2366f1] dark:text-[#78a5ff]">
            <ShieldCheck size={19} />
          </span>
          <div>
            <strong className="text-[10px] text-[#192338] dark:text-[#edf2fb]">
              Mode invité
            </strong>
            <p className="mt-1 text-[9px] leading-relaxed text-[#748197] dark:text-[#a0aec2]">
              Aucun compte ni synchronisation entre appareils n’est nécessaire.
            </p>
          </div>
        </div>
      </section>
    </section>
  )
}
