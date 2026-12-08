import type { ReactNode } from "react";
import type { DashboardView, Theme } from "../../types/app";
import { Brand } from "./Brand";
import { DashboardNavigation } from "./DashboardNavigation";

type DashboardLayoutProps = {
  activePage: DashboardView;
  theme: Theme;
  onNavigate: (view: DashboardView) => void;
  onReturnHome: () => void;
  children: ReactNode;
};

export function DashboardLayout({
  activePage,
  theme,
  onNavigate,
  onReturnHome,
  children,
}: Readonly<DashboardLayoutProps>) {
  return (
    <div
      className={`min-h-screen transition-colors ${
        theme === "dark"
          ? "dark bg-[#111724] text-[#edf2fb]"
          : "bg-[#f7f9fc] text-[#192338]"
      }`}
      data-theme={theme}
    >
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-62.5 flex-col border-r border-[#e8edf4] bg-white px-4.5 pb-5 pt-6.5 dark:border-[#2b374a] dark:bg-[#171f2e] min-[761px]:flex">
        <Brand onClick={onReturnHome} />
        <p className="mb-3.25 ml-2.5 mt-11.75 text-base font-bold tracking-[1.3px] text-[#748197] dark:text-[#a0aec2]">
          VOTRE ESPACE
        </p>
        <DashboardNavigation
          activePage={activePage}
          onNavigate={onNavigate}
          onReturnHome={onReturnHome}
        />
        <div className="mt-auto rounded-xl border border-[#e8edf4] bg-[#f7f9fc] p-3.5 dark:border-[#2b374a] dark:bg-[#111724]">
          <span className="text-base text-[#22a477]" aria-hidden="true">
            ●
          </span>
          <p className="mb-1 mt-2 text-base font-bold">
            Vos liens restent privés.
          </p>
          <span className="text-base text-[#748197] dark:text-[#a0aec2]">
            Un espace simple, à votre rythme.
          </span>
        </div>
      </aside>

      <div className="min-h-screen min-[761px]:ml-62.5">
        <header className="flex h-15 items-center justify-between border-b border-[#e8edf4] bg-white px-4.75 dark:border-[#2b374a] dark:bg-[#171f2e] min-[761px]:h-16.5 min-[761px]:justify-end min-[761px]:gap-3.75 min-[761px]:px-[5%]">
          <div className="min-[761px]:hidden">
            <Brand onClick={onReturnHome} compact />
          </div>
          <span className="hidden text-base text-[#748197] dark:text-[#a0aec2] min-[761px]:inline">
            Espace Droply
          </span>
          <span className="flex items-center gap-1.75 rounded-full border border-[#e8edf4] py-1 pl-1 pr-2.5 text-base text-[#748197] dark:border-[#2b374a] dark:text-[#a0aec2]">
            <span className="grid size-6 place-items-center rounded-full bg-[#eaf0ff] font-bold text-[#3c65bb]">
              G
            </span>{" "}
            Invité
          </span>
        </header>
        <main className="mx-auto w-full max-w-262.5 px-4 pb-23.5 pt-6 min-[761px]:px-[5%] min-[761px]:pb-8.5 min-[761px]:pt-9.75">
          {children}
        </main>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#e8edf4] bg-white px-1.75 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.75 shadow-[0_-7px_20px_#1118270a] dark:border-[#2b374a] dark:bg-[#171f2e] min-[761px]:hidden">
        <DashboardNavigation
          activePage={activePage}
          onNavigate={onNavigate}
          onReturnHome={onReturnHome}
          mobile
        />
      </div>
    </div>
  );
}
