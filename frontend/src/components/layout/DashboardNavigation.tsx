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
}: DashboardNavigationProps) {
  return (
    <nav
      className={`flex gap-1 ${mobile ? 'mx-auto max-w-[420px] flex-row justify-around' : 'flex-col'}`}
      aria-label="Navigation du tableau de bord"
    >
      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className={`flex min-h-[43px] items-center gap-[11px] rounded-lg px-[11px] text-left text-xs transition-colors ${
            activePage === id
              ? 'bg-[#2366f1]/10 font-semibold text-[#2366f1] dark:text-[#8eb0ff]'
              : 'text-[#748197] hover:bg-[#f7f9fc] hover:text-[#192338] dark:text-[#a0aec2] dark:hover:bg-[#202a3a] dark:hover:text-[#edf2fb]'
          } ${
            mobile
              ? 'min-w-[82px] flex-col justify-center gap-[3px] px-1 py-1 text-[9px] max-[480px]:min-w-[62px] max-[480px]:text-[8px]'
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
        className={`flex min-h-[43px] items-center gap-[11px] border-0 border-t border-solid border-[#e8edf4] px-[11px] text-left text-xs text-[#2366f1] hover:bg-[#f7f9fc] dark:border-[#2b374a] dark:text-[#8eb0ff] dark:hover:bg-[#202a3a] ${
          mobile
            ? 'min-w-[60px] flex-col justify-center gap-[3px] border-0 px-1 py-1 text-center text-[8px] max-[480px]:min-w-[62px]'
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
