import { ArrowDownToLine, ArrowRight, Check, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react'
import { Brand } from '../components/layout/Brand'
import { UrlEntryForm } from '../components/UrlEntryForm'
import type { Theme } from '../types/app'

type LandingPageProps = {
  theme: Theme
  url: string
  onUrlChange: (value: string) => void
  onOpenDashboard: () => void
  onThemeChange: (theme: Theme) => void
}

const benefits = [
  {
    number: '01',
    title: 'Collez un lien',
    description: 'Commencez avec une adresse provenant d’une source prise en charge.',
  },
  {
    number: '02',
    title: 'Choisissez votre option',
    description: 'Consultez les formats réellement disponibles pour votre contenu.',
  },
  {
    number: '03',
    title: 'Récupérez votre fichier',
    description: 'Téléchargez-le directement sur votre appareil.',
  },
]

export function LandingPage({
  theme,
  url,
  onUrlChange,
  onOpenDashboard,
  onThemeChange,
}: Readonly<LandingPageProps>) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-white text-[#172033] dark:bg-[#111724] dark:text-[#edf2fb]">
      <div
        className="pointer-events-none absolute -right-36 -top-32 size-130 rounded-full bg-[#eaf1ff] blur-3xl dark:bg-[#202e49]"
        aria-hidden="true"
      />
      <header className="relative z-10 mx-auto flex h-17 w-[calc(100%-36px)] items-center justify-between gap-2 border-b border-[#e8edf45e] dark:border-[#2b374a] min-[701px]:h-20.5 min-[701px]:w-[min(1200px,calc(100%-64px))]">
        <a className="text-inherit no-underline" href="#top" aria-label="Droply, accueil">
          <Brand compact />
        </a>
        <nav className="hidden gap-7.75 min-[701px]:flex" aria-label="Navigation du site">
          <a className="text-base font-medium text-[#647188] no-underline transition hover:text-[#2366f1] dark:text-[#a0aec2]" href="#how-it-works">
            Comment ça marche
          </a>
          <a className="text-base font-medium text-[#647188] no-underline transition hover:text-[#2366f1] dark:text-[#a0aec2]" href="#privacy">
            Confidentialité
          </a>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <button
            aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
            aria-pressed={theme === 'dark'}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#dfe7f3] bg-white px-2.5 text-base font-semibold text-[#27344a] transition hover:border-[#b6cbf5] hover:text-[#2366f1] dark:border-[#3a4960] dark:bg-[#171f2e] dark:text-[#edf2fb] dark:hover:text-[#9bb8f4] min-[480px]:px-3"
            type="button"
            onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            <span className="hidden min-[480px]:inline">
              {theme === 'dark' ? 'Clair' : 'Sombre'}
            </span>
          </button>
          <button
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#dfe7f3] bg-white px-2.5 text-base font-semibold text-[#27344a] transition hover:border-[#b6cbf5] hover:text-[#2366f1] dark:border-[#3a4960] dark:bg-[#171f2e] dark:text-[#edf2fb] min-[480px]:gap-2 min-[480px]:px-3"
            type="button"
            onClick={onOpenDashboard}
          >
            <span className="min-[480px]:hidden">Mon espace</span>
            <span className="hidden min-[480px]:inline">Ouvrir mon espace</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </header>

      <main id="top">
        <section className="relative mx-auto grid w-[calc(100%-36px)] grid-cols-1 gap-8.75 py-14 min-[821px]:min-h-147.5 min-[821px]:w-[min(1200px,calc(100%-64px))] min-[821px]:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] min-[821px]:items-center min-[821px]:gap-[clamp(35px,7vw,95px)] min-[821px]:py-15.25 min-[821px]:pb-17.75 min-[901px]:min-h-147.5 min-[901px]:gap-6.25 min-[901px]:grid-cols-[minmax(0,1fr)_minmax(300px,0.85fr)]">
          <div className="relative z-1 max-w-138.75">
            <span className="inline-flex items-center gap-1.75 text-base font-extrabold tracking-[1.15px] text-[#4a70bd] dark:text-[#9bb8f4]">
              <Sparkles size={14} /> LE PLAISIR DE FAIRE SIMPLE
            </span>
            <h1 className="mb-4 mt-3.75 max-w-140 text-[clamp(43px,11vw,60px)] font-bold leading-[1.04] tracking-[-2.8px] min-[701px]:mb-4 min-[701px]:mt-4.75 min-[701px]:text-[clamp(42px,5.2vw,68px)] min-[701px]:tracking-[-3.7px] min-[901px]:text-[clamp(40px,6vw,56px)] min-[901px]:tracking-[-2.8px]">
              Vos contenus,
              <span className="block text-[#2366f1]"> tout simplement.</span>
            </h1>
            <p className="max-w-117.5 text-base leading-[1.75] text-[#68758a] dark:text-[#a0aec2]">
              Droply vous aide à retrouver les options disponibles pour les
              contenus que vous êtes autorisé à télécharger.
            </p>

            <div className="mt-5.75 max-w-none rounded-[14px] border border-[#e4eaf3] bg-white p-3.5 shadow-[0_16px_48px_#293e6810] dark:border-[#2b374a] dark:bg-[#171f2e] min-[701px]:mt-7.25 min-[701px]:max-w-115 min-[701px]:p-4.25">
              <p className="mb-3 text-base font-bold text-[#26334a] dark:text-[#edf2fb]">Commencez avec un lien</p>
              <UrlEntryForm
                value={url}
                onChange={onUrlChange}
                onSubmit={onOpenDashboard}
                submitLabel="Continuer vers Droply"
                id="landing-source-url"
              />
              <span className="mt-2.75 flex items-center gap-1.5 text-base text-[#758198] dark:text-[#a0aec2] [&_svg]:text-[#1a9b70]">
                <ShieldCheck size={15} /> Pas de compte nécessaire pour commencer.
              </span>
            </div>

            <div className="mt-4.75 flex flex-wrap gap-3 min-[701px]:gap-5">
              <span className="inline-flex items-center gap-1.5 text-base font-medium text-[#5c6a80] dark:text-[#a0aec2]">
                <Check size={15} className="text-[#15976c]" /> Historique sur votre appareil
              </span>
              <span className="inline-flex items-center gap-1.5 text-base font-medium text-[#5c6a80] dark:text-[#a0aec2]">
                <Check size={15} className="text-[#15976c]" /> Sans compte
              </span>
            </div>
          </div>

          <div className="relative grid min-h-88.75 place-items-center min-[701px]:min-h-107.5" aria-label="Aperçu de Droply">
            <div className="absolute size-67.5 rounded-full border border-[#e1eaff] min-[701px]:size-92.5 min-[901px]:size-77.5" aria-hidden="true" />
            <div className="absolute size-87.5 rounded-full border border-[#d7e5ff] min-[701px]:size-117.5 min-[901px]:size-97.5" aria-hidden="true" />
            <div className="relative z-1 w-[min(calc(100%-20px),400px)] overflow-hidden rounded-[18px] border border-[#e2e8f2] bg-white shadow-[0_29px_75px_#24417019,0_5px_16px_#1720330b] dark:border-[#2b374a] dark:bg-[#171f2e] min-[701px]:w-full min-[701px]:max-w-107.5 min-[701px]:rotate-[1.1deg]">
              <div className="flex h-15.25 items-center justify-between border-b border-[#edf0f5] px-5 dark:border-[#2b374a]">
                <Brand compact />
                <span className="rounded-full bg-[#f4f6fa] px-2.25 py-1.5 text-base text-[#718098] dark:bg-[#202a3a] dark:text-[#a0aec2]">
                  Espace invité
                </span>
              </div>
              <div className="p-5.5 min-[701px]:px-6.5 min-[701px]:pb-5.5 min-[701px]:pt-6.5">
                <span className="text-base font-extrabold tracking-[1.1px] text-[#5680d4] dark:text-[#9bb8f4]">VOTRE ESPACE</span>
                <h2 className="mb-4.75 mt-2.25 text-2xl font-bold tracking-[-0.75px] text-[#1b263b] dark:text-[#edf2fb]">
                  Tout commence par un lien.
                </h2>
                <div className="flex h-11 items-center gap-2.25 rounded-lg border border-[#e3e9f2] px-2.75 text-base text-[#8290a4] dark:border-[#3a4960] dark:text-[#a0aec2]">
                  <span className="text-base text-[#74839b]">↗</span>
                  <span>https://exemple.com/video</span>
                </div>
                <div className="mt-2.25 flex h-11.25 items-center justify-center gap-2 rounded-lg bg-[#2366f1] text-base font-semibold text-white">
                  <span>Analyser le lien</span>
                  <ArrowRight size={15} />
                </div>
                <div className="my-5.5 h-px bg-[#edf0f5] dark:bg-[#2b374a]" />
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-[10px] bg-[#edf4ff] text-[#246de3]">
                    <ArrowDownToLine size={17} />
                  </span>
                  <span className="grid gap-1">
                    <strong className="text-base text-[#2b364b] dark:text-[#edf2fb]">Votre contenu</strong>
                    <small className="text-base text-[#8490a2] dark:text-[#a0aec2]">Prêt à être retrouvé</small>
                  </span>
                  <span className="ml-auto grid size-5.5 place-items-center rounded-full bg-[#e3f6ed] text-[#138b61]">
                    <Check size={14} />
                  </span>
                </div>
              </div>
            </div>
            <div className="absolute bottom-1.25 right-0 z-2 flex items-center gap-2.25 rounded-xl border border-[#e7edf5] bg-white px-3.75 py-3 shadow-[0_11px_33px_#1f355514] dark:border-[#2b374a] dark:bg-[#202a3a] min-[701px]:bottom-5.75 min-[701px]:-right-3.5 min-[701px]:rotate-[-1.5deg] min-[901px]:-right-1.25">
              <span className="grid size-7.75 place-items-center rounded-[9px] bg-[#eaf8f1] text-[#168d65]">
                <ShieldCheck size={18} />
              </span>
              <span className="grid gap-0.75">
                <strong className="text-base text-[#28354b] dark:text-[#edf2fb]">Vos liens restent privés</strong>
                <small className="text-base text-[#7d899d] dark:text-[#a0aec2]">La simplicité, sans compromis.</small>
              </span>
            </div>
          </div>
        </section>

        <section className="bg-[#f8faff] px-4.5 py-12.25 dark:bg-[#151d2b] min-[701px]:px-8 min-[701px]:py-15.5 min-[701px]:pb-17.5" id="how-it-works">
          <div className="text-center">
            <span className="text-base font-extrabold tracking-[1.15px] text-[#4a70bd] dark:text-[#9bb8f4]">TROIS ÉTAPES, C’EST TOUT</span>
            <h2 className="mt-2.5 text-[clamp(24px,3vw,34px)] font-bold tracking-[-1.2px] text-[#1b263b] dark:text-[#edf2fb]">
              Clair dès le premier clic.
            </h2>
          </div>
          <div className="mx-auto mt-5.75 grid max-w-275 grid-cols-1 gap-2.5 min-[701px]:mt-7.75 min-[701px]:grid-cols-3 min-[701px]:gap-3.5">
            {benefits.map((benefit) => (
              <article className="rounded-xl border border-[#e6ecf5] bg-white p-4 dark:border-[#2b374a] dark:bg-[#171f2e] min-[701px]:min-h-38.75 min-[701px]:p-5.25" key={benefit.number}>
                <span className="text-base font-extrabold tracking-[1px] text-[#4d79ce] dark:text-[#9bb8f4]">
                  {benefit.number}
                </span>
                <h3 className="mb-1.5 mt-2.25 text-base font-bold text-[#253148] dark:text-[#edf2fb] min-[701px]:mt-3.5">
                  {benefit.title}
                </h3>
                <p className="max-w-71.25 text-base leading-[1.65] text-[#718097] dark:text-[#a0aec2]">
                  {benefit.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="mx-auto my-7 flex w-[calc(100%-36px)] max-w-275 items-start gap-3.5 rounded-xl border border-[#dbe8ff] bg-[#f4f8ff] p-4 text-[#2366f1] dark:border-[#29436d] dark:bg-[#18263d] min-[701px]:my-9.5 min-[701px]:mb-12.5 min-[701px]:items-center min-[701px]:px-5.5 min-[701px]:py-4.75"
          id="privacy"
        >
          <ShieldCheck className="mt-0.5 shrink-0" size={22} />
          <div>
            <h2 className="text-base font-bold text-[#253148] dark:text-[#edf2fb]">
              Votre historique vous appartient.
            </h2>
            <p className="mt-1 text-base leading-normal text-[#687891] dark:text-[#a0aec2]">
              Il est destiné à rester sur votre appareil et n’est pas synchronisé
              avec un compte.
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex min-h-15.5 w-[calc(100%-36px)] items-center justify-between border-t border-[#edf0f5] dark:border-[#2b374a] min-[701px]:min-h-17 min-[701px]:w-[min(1200px,calc(100%-64px))]">
        <span className="scale-90 origin-left"><Brand compact /></span>
        <span className="max-w-51.25 text-right text-base leading-normal text-[#7a879a] dark:text-[#a0aec2]">
          Utilisez Droply uniquement pour les contenus que vous avez le droit de télécharger.
        </span>
      </footer>
    </div>
  )
}
