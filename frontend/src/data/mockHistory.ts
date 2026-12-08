import type { HistoryEntry } from '../types/app'

export const mockHistory: HistoryEntry[] = [
  {
    id: 'coast',
    title: 'Voyage au bord de mer',
    source: 'media.example.com',
    format: 'MP4 · 1080p',
    date: "Aujourd’hui, 10:42",
    accent: 'blue',
  },
  {
    id: 'recipe',
    title: 'Recette de saison',
    source: 'videos.example.org',
    format: 'MP4 · 720p',
    date: 'Hier, 16:18',
    accent: 'violet',
  },
  {
    id: 'mountain',
    title: 'Balade en montagne',
    source: 'clips.example.net',
    format: 'MP4 · 1080p',
    date: '12 mai 2026, 09:31',
    accent: 'green',
  },
]
