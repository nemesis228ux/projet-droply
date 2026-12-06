import { useState, type FormEvent } from 'react'
import {
  ArrowRight,
  Check,
  Clock3,
  CloudDownload,
  FileVideo2,
  History,
  Home,
  Info,
  Link2,
  Moon,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  type LucideIcon,
} from 'lucide-react'
import { Button } from './components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card'
import { Input } from './components/ui/input'
import './App.css'

type Page = 'home' | 'history' | 'settings'
type Theme = 'light' | 'dark'

const navigation: { id: Page; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Accueil', icon: Home },
  { id: 'history', label: 'Historique', icon: History },
  { id: 'settings', label: 'Paramètres', icon: Settings2 },
]

const mockHistory = [
  {
    title: 'Voyage au bord de mer',
    source: 'media.example.com',
    format: 'MP4 · 1080p',
    date: "Aujourd'hui, 10:42",
    color: 'blue',
  },
  {
    title: 'Recette de saison',
    source: 'videos.example.org',
    format: 'MP4 · 720p',
    date: 'Hier, 16:18',
    color: 'violet',
  },
  {
    title: 'Balade en montagne',
    source: 'clips.example.net',
    format: 'MP4 · 1080p',
    date: '12 mai 2026, 09:31',
    color: 'green',
  },
]

function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        <CloudDownload size={21} strokeWidth={2.5} />
      </span>
      <span className="brand-name">droply</span>
    </div>
  )
}

function PageHeading({ page }: { page: Page }) {
  const headings: Record<Page, { eyebrow: string; title: string; description: string }> = {
    home: {
      eyebrow: 'VOTRE ESPACE',
      title: 'Bonjour, bienvenue chez Droply',
      description: 'Enregistrez vos contenus autorisés simplement et retrouvez-les facilement.',
    },
    history: {
      eyebrow: 'VOTRE ACTIVITÉ',
      title: 'Historique',
      description: 'Retrouvez ici les dernières opérations effectuées sur cet appareil.',
    },
    settings: {
      eyebrow: 'PERSONNALISATION',
      title: 'Paramètres',
      description: 'Ajustez votre expérience Droply et découvrez comment vos données sont protégées.',
    },
  }
  const heading = headings[page]

  return (
    <div className="page-heading">
      <p className="eyebrow">{heading.eyebrow}</p>
      <h1>{heading.title}</h1>
      <p className="page-description">{heading.description}</p>
    </div>
  )
}

function HistoryItem({
  item,
}: {
  item: (typeof mockHistory)[number]
}) {
  return (
    <div className="history-item">
      <div className={`file-icon file-icon-${item.color}`} aria-hidden="true">
        <FileVideo2 size={20} />
      </div>
      <div className="history-item-main">
        <strong>{item.title}</strong>
        <span>{item.source}</span>
      </div>
      <span className="format-label">{item.format}</span>
      <span className="history-date">{item.date}</span>
      <Check className="history-check" size={18} aria-label="Terminé" />
    </div>
  )
}

function HomePage({
  url,
  onUrlChange,
  onAnalyze,
  analysisReady,
}: {
  url: string
  onUrlChange: (value: string) => void
  onAnalyze: (event: FormEvent<HTMLFormElement>) => void
  analysisReady: boolean
}) {
  return (
    <>
      <section className="home-grid" aria-label="Analyser un lien">
        <Card className="analyzer-card">
          <div className="analyzer-decoration" aria-hidden="true">
            <Sparkles size={19} />
          </div>
          <CardHeader className="analyzer-heading">
            <span className="section-kicker">RAPIDE. SIMPLE. À VOUS.</span>
            <CardTitle>Un lien, et c’est parti.</CardTitle>
            <p>Collez le lien d’un contenu que vous êtes autorisé à télécharger.</p>
          </CardHeader>
          <CardContent>
            <form className="analyze-form" onSubmit={onAnalyze}>
              <label htmlFor="source-url">Lien du contenu</label>
              <div className="url-input-wrap">
                <Link2 size={19} aria-hidden="true" />
                <Input
                  id="source-url"
                  type="url"
                  placeholder="https://exemple.com/video"
                  value={url}
                  onChange={(event) => onUrlChange(event.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="lg" className="analyze-button">
                Analyser le lien <ArrowRight size={18} />
              </Button>
            </form>
            <div className="privacy-note">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>Vos liens ne sont pas conservés dans votre historique.</span>
            </div>
            <p className="demo-caption">
              Démonstration : aucune requête n’est envoyée à un service externe.
            </p>
          </CardContent>
        </Card>

        <Card className="how-card">
          <CardHeader>
            <span className="section-kicker">COMMENT ÇA MARCHE</span>
            <CardTitle>Simple comme bonjour</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="steps-list">
              <li>
                <span className="step-number">01</span>
                <div>
                  <strong>Collez votre lien</strong>
                  <p>Depuis une source prise en charge.</p>
                </div>
              </li>
              <li>
                <span className="step-number">02</span>
                <div>
                  <strong>Choisissez votre format</strong>
                  <p>Les options disponibles seront affichées.</p>
                </div>
              </li>
              <li>
                <span className="step-number">03</span>
                <div>
                  <strong>Récupérez votre fichier</strong>
                  <p>Directement sur votre appareil.</p>
                </div>
              </li>
            </ol>
            <div className="usage-note">
              <Info size={17} aria-hidden="true" />
              <p>Utilisez Droply uniquement pour des contenus que vous avez le droit de télécharger.</p>
            </div>
          </CardContent>
        </Card>
      </section>

      {analysisReady && (
        <Card className="preview-card" aria-live="polite">
          <div className="preview-icon">
            <Check size={20} />
          </div>
          <div>
            <span className="section-kicker">APERÇU SIMULÉ</span>
            <h2>Votre lien est prêt pour la suite</h2>
            <p>
              L’analyse réelle et les options de téléchargement seront connectées dans un prochain sprint.
            </p>
          </div>
          <span className="demo-badge">Démo</span>
        </Card>
      )}

      <section className="recent-section">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">POUR REPRENDRE</p>
            <h2>Activité récente</h2>
          </div>
          <span className="sample-label">Exemples</span>
        </div>
        <Card className="history-list-card">
          <CardContent className="history-list">
            {mockHistory.slice(0, 2).map((item) => (
              <HistoryItem key={item.title} item={item} />
            ))}
          </CardContent>
        </Card>
      </section>
    </>
  )
}

function HistoryPage() {
  return (
    <section className="history-page">
      <div className="history-summary">
        <div className="summary-icon">
          <Clock3 size={21} />
        </div>
        <div>
          <strong>Tout au même endroit</strong>
          <p>Ces exemples illustrent l’historique local de Droply.</p>
        </div>
        <span className="sample-label">Données simulées</span>
      </div>
      <Card className="history-list-card">
        <CardContent className="history-list">
          {mockHistory.map((item) => (
            <HistoryItem key={item.title} item={item} />
          ))}
        </CardContent>
      </Card>
      <div className="local-storage-note">
        <Info size={18} />
        <p>
          Dans la version finale, votre historique sera enregistré uniquement dans le navigateur
          de cet appareil. Il ne sera pas envoyé au serveur ni synchronisé.
        </p>
      </div>
    </section>
  )
}

function SettingsPage({
  theme,
  onThemeChange,
}: {
  theme: Theme
  onThemeChange: (value: Theme) => void
}) {
  return (
    <section className="settings-grid">
      <Card>
        <CardHeader>
          <span className="section-kicker">APPARENCE</span>
          <CardTitle>Thème de l’application</CardTitle>
          <p>Choisissez l’apparence qui vous convient.</p>
        </CardHeader>
        <CardContent>
          <div className="theme-options" role="group" aria-label="Choisir le thème">
            <Button
              type="button"
              variant={theme === 'light' ? 'default' : 'outline'}
              onClick={() => onThemeChange('light')}
              aria-pressed={theme === 'light'}
            >
              <Sun size={17} /> Clair
            </Button>
            <Button
              type="button"
              variant={theme === 'dark' ? 'default' : 'outline'}
              onClick={() => onThemeChange('dark')}
              aria-pressed={theme === 'dark'}
            >
              <Moon size={17} /> Sombre
            </Button>
          </div>
          <p className="setting-footnote">Le choix du thème est temporaire dans cette démonstration.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <span className="section-kicker">CONFIDENTIALITÉ</span>
          <CardTitle>Vos données restent les vôtres</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="privacy-setting">
            <div className="privacy-setting-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <strong>Historique sur votre appareil</strong>
              <p>
                L’historique sera stocké localement et ne sera jamais envoyé à l’API Droply.
              </p>
            </div>
          </div>
          <div className="privacy-setting">
            <div className="privacy-setting-icon">
              <Info size={20} />
            </div>
            <div>
              <strong>Mode invité</strong>
              <p>Aucun compte ni synchronisation entre appareils n’est nécessaire.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="about-card">
        <CardContent>
          <div className="about-mark"><CloudDownload size={20} /></div>
          <div>
            <strong>Droply</strong>
            <p>Une expérience simple pour les contenus que vous êtes autorisé à récupérer.</p>
          </div>
          <span className="version-pill">MVP · aperçu</span>
        </CardContent>
      </Card>
    </section>
  )
}

function App() {
  const [page, setPage] = useState<Page>('home')
  const [theme, setTheme] = useState<Theme>('light')
  const [url, setUrl] = useState('')
  const [analysisReady, setAnalysisReady] = useState(false)

  const handleAnalyze = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAnalysisReady(true)
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <Brand />
        <div className="sidebar-label">MENU</div>
        <Navigation page={page} onNavigate={setPage} />
        <div className="sidebar-bottom">
          <div className="sidebar-help-icon"><ShieldCheck size={19} /></div>
          <p>Vos contenus, votre choix.</p>
          <span>Téléchargez de manière responsable.</span>
        </div>
        <div className="sidebar-footer">DROPly · ESPACE INVITÉ</div>
      </aside>

      <div className="main-panel">
        <header className="topbar">
          <div className="mobile-brand"><Brand /></div>
          <div className="topbar-context">
            <span className="demo-dot" />
            <span>Mode démonstration</span>
          </div>
          <div className="guest-badge"><span>G</span> Invité</div>
        </header>
        <main className="main-content">
          <PageHeading page={page} />
          {page === 'home' && (
            <HomePage
              url={url}
              onUrlChange={(value) => {
                setUrl(value)
                setAnalysisReady(false)
              }}
              onAnalyze={handleAnalyze}
              analysisReady={analysisReady}
            />
          )}
          {page === 'history' && <HistoryPage />}
          {page === 'settings' && (
            <SettingsPage theme={theme} onThemeChange={setTheme} />
          )}
          <footer className="page-footer">
            <span>Droply · Une expérience plus simple, à votre rythme.</span>
            <span>Utilisation responsable uniquement</span>
          </footer>
        </main>
      </div>

      <div className="mobile-nav-wrap">
        <Navigation page={page} onNavigate={setPage} />
      </div>
    </div>
  )
}

function Navigation({
  page,
  onNavigate,
}: {
  page: Page
  onNavigate: (value: Page) => void
}) {
  return (
    <nav className="navigation" aria-label="Navigation principale">
      {navigation.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className={`nav-item${page === id ? ' nav-item-active' : ''}`}
          onClick={() => onNavigate(id)}
          aria-current={page === id ? 'page' : undefined}
        >
          <Icon size={19} strokeWidth={page === id ? 2.2 : 1.8} aria-hidden="true" />
          <span>{label}</span>
          {id === 'history' && page === id && <span className="nav-indicator" />}
        </button>
      ))}
    </nav>
  )
}

export default App
