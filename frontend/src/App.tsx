import { useState } from 'react'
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

  if (view === 'landing') {
    return (
      <LandingPage
        url={sourceUrl}
        onUrlChange={setSourceUrl}
        onOpenDashboard={() => setView('dashboard')}
      />
    )
  }

  return (
    <DashboardLayout
      activePage={view}
      theme={theme}
      onNavigate={setView}
      onReturnHome={() => setView('landing')}
    >
      {view === 'dashboard' && (
        <DashboardPage url={sourceUrl} onUrlChange={setSourceUrl} />
      )}
      {view === 'history' && <HistoryPage />}
      {view === 'settings' && (
        <SettingsPage theme={theme} onThemeChange={setTheme} />
      )}
    </DashboardLayout>
  )
}

export default App
