import { ArrowLeft, ChartNoAxesCombined, History, Settings2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { DashboardView } from '../../types/app'

const items: { id: DashboardView; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Vue d’ensemble', icon: ChartNoAxesCombined },
  { id: 'history', label: 'Historique', icon: History },
  { id: 'settings', label: 'Paramètres', icon: Settings2 },
]

type DashboardNavigationProps = {
  activePage: DashboardView
  onNavigate: (view: DashboardView) => void
  onReturnHome: () => void
  mobile?: boolean
}

export function DashboardNavigation({
  activePage,
  onNavigate,
  onReturnHome,
  mobile = false,
}: Readonly<DashboardNavigationProps>) {
  return (
    <nav
      className={`flex gap-1 ${mobile ? 'mx-auto max-w-105 flex-row justify-around' : 'flex-col'}`}
      aria-label="Navigation du tableau de bord"
    >
      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className={`flex min-h-10.75 items-center gap-2.75 rounded-lg px-2.75 text-left text-base transition-colors ${
            activePage === id
              ? 'bg-[#2366f1]/10 font-semibold text-[#2366f1] dark:text-[#8eb0ff]'
              : 'text-[#748197] hover:bg-[#f7f9fc] hover:text-[#192338] dark:text-[#a0aec2] dark:hover:bg-[#202a3a] dark:hover:text-[#edf2fb]'
          } ${
            mobile
              ? 'min-w-20.5 flex-col justify-center gap-0.75 px-1 py-1 text-base max-[480px]:min-w-15.5'
              : ''
          }`}
          aria-current={activePage === id ? 'page' : undefined}
          onClick={() => onNavigate(id)}
        >
          <Icon size={18} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
      <button
        className={`flex min-h-10.75 items-center gap-2.75 border-0 border-t border-solid border-[#e8edf4] px-2.75 text-left text-base text-[#2366f1] hover:bg-[#f7f9fc] dark:border-[#2b374a] dark:text-[#8eb0ff] dark:hover:bg-[#202a3a] ${
          mobile
            ? 'min-w-15 flex-col justify-center gap-0.75 border-0 px-1 py-1 text-center text-base max-[480px]:min-w-15.5'
            : 'mt-5'
        }`}
        type="button"
        onClick={onReturnHome}
      >
        <ArrowLeft size={17} aria-hidden="true" />
        <span>Retour à l’accueil</span>
      </button>
    </nav>
  )
}
