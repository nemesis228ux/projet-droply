import { Download, Moon, ShieldCheck, Sun } from 'lucide-react'
import { Button } from '../components/ui/button'
import type { Theme } from '../types/app'

type SettingsPageProps = {
  theme: Theme
  onThemeChange: (theme: Theme) => void
  canInstall: boolean
  isInstalled: boolean
  installError: string | null
  onInstall: () => void
}

export function SettingsPage({
  theme,
  onThemeChange,
  canInstall,
  isInstalled,
  installError,
  onInstall,
}: Readonly<SettingsPageProps>) {
  return (
    <section className="grid max-w-195 gap-3.5">
      <header className="mb-1.25">
        <span className="text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
          PERSONNALISATION
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-[-1px] text-[#192338] dark:text-[#edf2fb]">
          Paramètres
        </h1>
        <p className="mt-2 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
          Quelques réglages pour adapter Droply à vos habitudes.
        </p>
      </header>

      <section className="rounded-xl border border-[#e8edf4] bg-white p-4 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[561px]:p-4.75">
        <div>
          <span className="text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
            APPARENCE
          </span>
          <h2 className="mt-1.75 text-base font-bold text-[#192338] dark:text-[#edf2fb]">
            Votre thème
          </h2>
          <p className="mt-1.25 text-base text-[#748197] dark:text-[#a0aec2]">
            Choisissez l’apparence de votre espace.
          </p>
        </div>
        <div className="mt-4 flex gap-2" role="group" aria-label="Choisir le thème">
          <Button
            className={`min-h-10 min-w-25 gap-1.75 text-base ${
              theme === 'light'
                ? 'border-[#2366f1] bg-[#2366f1] text-white hover:bg-[#1d56d4]'
                : 'border-[#cbd5e1] bg-white text-[#192338] hover:bg-[#f1f5f9] dark:border-[#64748b] dark:bg-[#263449] dark:text-[#f1f5fb] dark:hover:bg-[#34445c]'
            }`}
            type="button"
            variant="outline"
            aria-pressed={theme === 'light'}
            onClick={() => onThemeChange('light')}
          >
            <Sun size={16} /> Clair
          </Button>
          <Button
            className={`min-h-10 min-w-25 gap-1.75 text-base ${
              theme === 'dark'
                ? 'border-[#2366f1] bg-[#2366f1] text-white hover:bg-[#1d56d4]'
                : 'border-[#cbd5e1] bg-white text-[#192338] hover:bg-[#f1f5f9] dark:border-[#64748b] dark:bg-[#263449] dark:text-[#f1f5fb] dark:hover:bg-[#34445c]'
            }`}
            type="button"
            variant="outline"
            aria-pressed={theme === 'dark'}
            onClick={() => onThemeChange('dark')}
          >
            <Moon size={16} /> Sombre
          </Button>
        </div>
        <p className="mt-2.5 text-base text-[#748197] dark:text-[#a0aec2]">
          Ce réglage est temporaire dans cet aperçu.
        </p>
      </section>

      <section className="rounded-xl border border-[#e8edf4] bg-white p-4 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[561px]:p-4.75">
        <span className="text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
          APPLICATION
        </span>
        <h2 className="mt-1.75 text-base font-bold text-[#192338] dark:text-[#edf2fb]">
          {isInstalled ? 'Droply est installé' : 'Installer Droply'}
        </h2>
        <p className="mt-1.25 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
          Accédez à Droply depuis l’écran d’accueil. L’interface peut s’ouvrir
          hors ligne; l’analyse et les téléchargements nécessitent une connexion.
        </p>
        {canInstall ? (
          <Button
            className="mt-3 min-h-11 gap-2 border-[#2366f1] bg-[#2366f1] text-white hover:bg-[#1d56d4]"
            type="button"
            onClick={onInstall}
          >
            <Download size={17} aria-hidden="true" />
            Installer l’application
          </Button>
        ) : !isInstalled ? (
          <p className="mt-3 rounded-lg bg-[#f7f9fc] p-3 text-base leading-relaxed text-[#748197] dark:bg-[#111724] dark:text-[#a0aec2]">
            Pour l’installer, utilisez le menu de votre navigateur et choisissez
            « Installer l’application » ou « Ajouter à l’écran d’accueil ».
          </p>
        ) : null}
        {installError && (
          <p
            className="mt-3 rounded-lg border border-[#f2c8c8] bg-[#fff6f6] p-3 text-base text-[#9b3434] dark:border-[#613737] dark:bg-[#321f24] dark:text-[#ffb4b4]"
            role="alert"
          >
            {installError}
          </p>
        )}
      </section>

      <section className="rounded-xl border border-[#e8edf4] bg-white p-4 pb-1.25 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[561px]:p-4.75 min-[561px]:pb-1.25">
        <div className="mb-2.5">
          <span className="text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
            VIE PRIVÉE
          </span>
          <h2 className="mt-1.75 text-base font-bold text-[#192338] dark:text-[#edf2fb]">
            Vos données restent les vôtres.
          </h2>
        </div>
        <div className="flex items-start gap-2.75 border-t border-[#e8edf4] py-3.25 dark:border-[#2b374a]">
          <span className="grid size-8.25 shrink-0 place-items-center rounded-[9px] bg-[#2366f1]/10 text-[#2366f1] dark:text-[#78a5ff]">
            <ShieldCheck size={19} />
          </span>
          <div>
            <strong className="text-base text-[#192338] dark:text-[#edf2fb]">
              Historique local
            </strong>
            <p className="mt-1 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
              Vos opérations restent sur cet appareil. Un lien n’est transmis à
              l’API que si vous relancez une analyse ou un téléchargement.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.75 border-t border-[#e8edf4] py-3.25 dark:border-[#2b374a]">
          <span className="grid size-8.25 shrink-0 place-items-center rounded-[9px] bg-[#2366f1]/10 text-[#2366f1] dark:text-[#78a5ff]">
            <ShieldCheck size={19} />
          </span>
          <div>
            <strong className="text-base text-[#192338] dark:text-[#edf2fb]">
              Mode invité
            </strong>
            <p className="mt-1 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
              Aucun compte ni synchronisation entre appareils n’est nécessaire.
            </p>
          </div>
        </div>
      </section>
    </section>
  )
}
