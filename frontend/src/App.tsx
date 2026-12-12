import { useCallback, useState } from 'react'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { DashboardPage } from './pages/DashboardPage'
import { HistoryPage } from './pages/HistoryPage'
import { LandingPage } from './pages/LandingPage'
import { SettingsPage } from './pages/SettingsPage'
import type { DashboardView, Theme } from './types/app'

function App() {
  const [view, setView] = useState<DashboardView | 'landing'>('landing')
  const [sourceUrl, setSourceUrl] = useState('')
  const [theme, setTheme] = useState<Theme>('light')
  const [pendingAnalysisUrl, setPendingAnalysisUrl] = useState<string | null>(
    null,
  )

  const reuseHistoryUrl = (url: string) => {
    setPendingAnalysisUrl(url)
    setSourceUrl(url)
    setView('dashboard')
  }
  const clearPendingAnalysisUrl = useCallback(() => {
    setPendingAnalysisUrl(null)
  }, [])

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      {view === 'landing' ? (
        <LandingPage
          theme={theme}
          url={sourceUrl}
          onUrlChange={setSourceUrl}
          onOpenDashboard={() => setView('dashboard')}
          onThemeChange={setTheme}
        />
      ) : (
        <DashboardLayout
          activePage={view}
          theme={theme}
          onNavigate={setView}
          onReturnHome={() => setView('landing')}
        >
          {view === 'dashboard' && (
            <DashboardPage
              url={sourceUrl}
              onUrlChange={setSourceUrl}
              autoAnalyzeUrl={pendingAnalysisUrl}
              onAutoAnalyzeStarted={clearPendingAnalysisUrl}
            />
          )}
          {view === 'history' && <HistoryPage onReuse={reuseHistoryUrl} />}
          {view === 'settings' && (
            <SettingsPage theme={theme} onThemeChange={setTheme} />
          )}
        </DashboardLayout>
      )}
    </div>
  )
}

export default App
