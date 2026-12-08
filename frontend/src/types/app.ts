export type DashboardView = 'dashboard' | 'history' | 'settings'

export type Theme = 'light' | 'dark'

export type HistoryEntry = {
  id: string
  title: string
  source: string
  format: string
  date: string
  accent: 'blue' | 'violet' | 'green'
}
