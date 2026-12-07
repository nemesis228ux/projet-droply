import { ArrowDownToLine, ArrowRight, Check, ShieldCheck, Sparkles } from 'lucide-react'
import { Brand } from '../components/layout/Brand'
import { UrlEntryForm } from '../components/UrlEntryForm'

type LandingPageProps = {
  url: string
  onUrlChange: (value: string) => void
  onOpenDashboard: () => void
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
  url,
  onUrlChange,
  onOpenDashboard,
}: LandingPageProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-white text-[#172033]">
      <div
        className="pointer-events-none absolute -right-36 -top-32 size-[520px] rounded-full bg-[#eaf1ff] blur-3xl"
        aria-hidden="true"
      />
      <header className="relative z-10 mx-auto flex h-[68px] w-[calc(100%_-_36px)] items-center justify-between border-b border-[#e8edf45e] min-[701px]:h-[82px] min-[701px]:w-[min(1200px,calc(100%_-_64px))]">
        <a className="text-inherit no-underline" href="#top" aria-label="Droply, accueil">
          <Brand compact />
        </a>
        <nav className="hidden gap-[31px] min-[701px]:flex" aria-label="Navigation du site">
          <a className="text-xs font-medium text-[#647188] no-underline transition hover:text-[#2366f1]" href="#how-it-works">
            Comment ça marche
          </a>
          <a className="text-xs font-medium text-[#647188] no-underline transition hover:text-[#2366f1]" href="#privacy">
            Confidentialité
          </a>
        </nav>
        <button
          className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-[#dfe7f3] bg-white px-3 text-[10px] font-semibold text-[#27344a] transition hover:border-[#b6cbf5] hover:text-[#2366f1] min-[701px]:min-h-[39px] min-[701px]:px-[15px] min-[701px]:text-[11px]"
          type="button"
          onClick={onOpenDashboard}
        >
          Ouvrir mon espace <ArrowRight size={16} />
        </button>
      </header>

      <main id="top">
        <section className="relative mx-auto grid w-[calc(100%_-_36px)] grid-cols-1 gap-[35px] py-14 min-[821px]:min-h-[590px] min-[821px]:w-[min(1200px,calc(100%_-_64px))] min-[821px]:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] min-[821px]:items-center min-[821px]:gap-[clamp(35px,7vw,95px)] min-[821px]:py-[61px] min-[821px]:pb-[71px] min-[901px]:min-h-[590px] min-[901px]:gap-[25px] min-[901px]:grid-cols-[minmax(0,1fr)_minmax(300px,0.85fr)]">
          <div className="relative z-[1] max-w-[555px]">
            <span className="inline-flex items-center gap-[7px] text-[9px] font-extrabold tracking-[1.15px] text-[#4a70bd]">
              <Sparkles size={14} /> LE PLAISIR DE FAIRE SIMPLE
            </span>
            <h1 className="mb-4 mt-[15px] max-w-[560px] text-[clamp(43px,11vw,60px)] font-bold leading-[1.04] tracking-[-2.8px] min-[701px]:mb-4 min-[701px]:mt-[19px] min-[701px]:text-[clamp(42px,5.2vw,68px)] min-[701px]:tracking-[-3.7px] min-[901px]:text-[clamp(40px,6vw,56px)] min-[901px]:tracking-[-2.8px]">
              Vos contenus,
              <span className="block text-[#2366f1]"> tout simplement.</span>
            </h1>
            <p className="max-w-[470px] text-[13px] leading-[1.75] text-[#68758a] min-[701px]:text-[15px]">
              Droply vous aide à retrouver les options disponibles pour les
              contenus que vous êtes autorisé à télécharger.
            </p>

            <div className="mt-[23px] max-w-none rounded-[14px] border border-[#e4eaf3] bg-white p-[14px] shadow-[0_16px_48px_#293e6810] min-[701px]:mt-[29px] min-[701px]:max-w-[460px] min-[701px]:p-[17px]">
              <p className="mb-3 text-xs font-bold text-[#26334a]">Commencez avec un lien</p>
              <UrlEntryForm
                value={url}
                onChange={onUrlChange}
                onSubmit={onOpenDashboard}
                submitLabel="Continuer vers Droply"
                id="landing-source-url"
              />
              <span className="mt-[11px] flex items-center gap-1.5 text-[9px] text-[#758198] [&_svg]:text-[#1a9b70]">
                <ShieldCheck size={15} /> Pas de compte nécessaire pour commencer.
              </span>
            </div>

            <div className="mt-[19px] flex flex-wrap gap-3 min-[701px]:gap-5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#5c6a80]">
                <Check size={15} className="text-[#15976c]" /> Historique sur votre appareil
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#5c6a80]">
                <Check size={15} className="text-[#15976c]" /> Sans compte
              </span>
            </div>
          </div>

          <div className="relative grid min-h-[355px] place-items-center min-[701px]:min-h-[430px]" aria-label="Aperçu de Droply">
            <div className="absolute size-[270px] rounded-full border border-[#e1eaff] min-[701px]:size-[370px] min-[901px]:size-[310px]" aria-hidden="true" />
            <div className="absolute size-[350px] rounded-full border border-[#d7e5ff] min-[701px]:size-[470px] min-[901px]:size-[390px]" aria-hidden="true" />
            <div className="relative z-[1] w-[min(calc(100%_-_20px),400px)] overflow-hidden rounded-[18px] border border-[#e2e8f2] bg-white shadow-[0_29px_75px_#24417019,0_5px_16px_#1720330b] min-[701px]:w-full min-[701px]:max-w-[430px] min-[701px]:rotate-[1.1deg]">
              <div className="flex h-[61px] items-center justify-between border-b border-[#edf0f5] px-5">
                <Brand compact />
                <span className="rounded-full bg-[#f4f6fa] px-[9px] py-1.5 text-[9px] text-[#718098]">
                  Espace invité
                </span>
              </div>
              <div className="p-[22px] min-[701px]:px-[26px] min-[701px]:pb-[22px] min-[701px]:pt-[26px]">
                <span className="text-[8px] font-extrabold tracking-[1.1px] text-[#5680d4]">VOTRE ESPACE</span>
                <h2 className="mb-[19px] mt-[9px] text-[22px] font-bold tracking-[-0.75px] text-[#1b263b]">
                  Tout commence par un lien.
                </h2>
                <div className="flex h-11 items-center gap-[9px] rounded-lg border border-[#e3e9f2] px-[11px] text-[10px] text-[#8290a4]">
                  <span className="text-base text-[#74839b]">↗</span>
                  <span>https://exemple.com/video</span>
                </div>
                <div className="mt-[9px] flex h-[41px] items-center justify-center gap-2 rounded-lg bg-[#2366f1] text-[10px] font-semibold text-white">
                  <span>Analyser le lien</span>
                  <ArrowRight size={15} />
                </div>
                <div className="my-[22px] h-px bg-[#edf0f5]" />
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 place-items-center rounded-[10px] bg-[#edf4ff] text-[#246de3]">
                    <ArrowDownToLine size={17} />
                  </span>
                  <span className="grid gap-1">
                    <strong className="text-[10px] text-[#2b364b]">Votre contenu</strong>
                    <small className="text-[9px] text-[#8490a2]">Prêt à être retrouvé</small>
                  </span>
                  <span className="ml-auto grid size-[22px] place-items-center rounded-full bg-[#e3f6ed] text-[#138b61]">
                    <Check size={14} />
                  </span>
                </div>
              </div>
            </div>
            <div className="absolute bottom-[5px] right-0 z-[2] flex items-center gap-[9px] rounded-xl border border-[#e7edf5] bg-white px-[15px] py-3 shadow-[0_11px_33px_#1f355514] min-[701px]:bottom-[23px] min-[701px]:right-[-14px] min-[701px]:rotate-[-1.5deg] min-[901px]:right-[-5px]">
              <span className="grid size-[31px] place-items-center rounded-[9px] bg-[#eaf8f1] text-[#168d65]">
                <ShieldCheck size={18} />
              </span>
              <span className="grid gap-[3px]">
                <strong className="text-[9px] text-[#28354b]">Vos liens restent privés</strong>
                <small className="text-[8px] text-[#7d899d]">La simplicité, sans compromis.</small>
              </span>
            </div>
          </div>
        </section>

        <section className="bg-[#f8faff] px-[18px] py-[49px] min-[701px]:px-8 min-[701px]:py-[62px] min-[701px]:pb-[70px]" id="how-it-works">
          <div className="text-center">
            <span className="text-[9px] font-extrabold tracking-[1.15px] text-[#4a70bd]">TROIS ÉTAPES, C’EST TOUT</span>
            <h2 className="mt-2.5 text-[clamp(24px,3vw,34px)] font-bold tracking-[-1.2px] text-[#1b263b]">
              Clair dès le premier clic.
            </h2>
          </div>
          <div className="mx-auto mt-[23px] grid max-w-[1100px] grid-cols-1 gap-2.5 min-[701px]:mt-[31px] min-[701px]:grid-cols-3 min-[701px]:gap-[14px]">
            {benefits.map((benefit) => (
              <article className="rounded-xl border border-[#e6ecf5] bg-white p-4 min-[701px]:min-h-[155px] min-[701px]:p-[21px]" key={benefit.number}>
                <span className="text-[10px] font-extrabold tracking-[1px] text-[#4d79ce]">
                  {benefit.number}
                </span>
                <h3 className="mb-1.5 mt-[9px] text-sm font-bold text-[#253148] min-[701px]:mt-[14px]">
                  {benefit.title}
                </h3>
                <p className="max-w-[285px] text-[11px] leading-[1.65] text-[#718097]">
                  {benefit.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="mx-auto my-7 flex w-[calc(100%_-_36px)] max-w-[1100px] items-start gap-3.5 rounded-xl border border-[#dbe8ff] bg-[#f4f8ff] p-4 text-[#2366f1] min-[701px]:my-[38px] min-[701px]:mb-[50px] min-[701px]:items-center min-[701px]:px-[22px] min-[701px]:py-[19px]"
          id="privacy"
        >
          <ShieldCheck className="mt-0.5 shrink-0" size={22} />
          <div>
            <h2 className="text-[13px] font-bold text-[#253148]">
              Votre historique vous appartient.
            </h2>
            <p className="mt-1 text-[10px] leading-[1.5] text-[#687891]">
              Il est destiné à rester sur votre appareil et n’est pas synchronisé
              avec un compte.
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex min-h-[62px] w-[calc(100%_-_36px)] items-center justify-between border-t border-[#edf0f5] min-[701px]:min-h-[68px] min-[701px]:w-[min(1200px,calc(100%_-_64px))]">
        <span className="scale-90 origin-left"><Brand compact /></span>
        <span className="max-w-[205px] text-right text-[9px] leading-[1.5] text-[#7a879a]">
          Utilisez Droply uniquement pour les contenus que vous avez le droit de télécharger.
        </span>
      </footer>
    </div>
  )
}
