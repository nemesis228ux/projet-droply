import { useCallback, useEffect, useState } from 'react'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { DashboardPage } from './pages/DashboardPage'
import { HistoryPage } from './pages/HistoryPage'
import { LandingPage } from './pages/LandingPage'
import { SettingsPage } from './pages/SettingsPage'
import type { DashboardView, Theme } from './types/app'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function isRunningStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator &&
      (navigator as Navigator & { standalone?: boolean }).standalone === true)
  )
}

function App() {
  const [view, setView] = useState<DashboardView | 'landing'>('landing')
  const [sourceUrl, setSourceUrl] = useState('')
  const [theme, setTheme] = useState<Theme>('light')
  const [pendingAnalysisUrl, setPendingAnalysisUrl] = useState<string | null>(
    null,
  )
  const [installPrompt, setInstallPrompt] =
    useState<InstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState(isRunningStandalone)
  const [installError, setInstallError] = useState<string | null>(null)

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const handleInstalled = () => {
      setIsInstalled(true)
      setInstallPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const reuseHistoryUrl = (url: string) => {
    setPendingAnalysisUrl(url)
    setSourceUrl(url)
    setView('dashboard')
  }
  const clearPendingAnalysisUrl = useCallback(() => {
    setPendingAnalysisUrl(null)
  }, [])
  const installApp = async () => {
    if (!installPrompt) {
      return
    }
    setInstallError(null)
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === 'accepted') {
        setIsInstalled(true)
      }
      setInstallPrompt(null)
    } catch {
      setInstallError(
        'La demande d’installation a échoué. Utilisez le menu de votre navigateur pour installer Droply.',
      )
    }
  }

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
            <SettingsPage
              theme={theme}
              onThemeChange={setTheme}
              canInstall={installPrompt !== null}
              isInstalled={isInstalled}
              installError={installError}
              onInstall={() => void installApp()}
            />
          )}
        </DashboardLayout>
      )}
    </div>
  )
}

export default App
