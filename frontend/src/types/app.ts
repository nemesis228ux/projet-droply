export type DashboardView = 'dashboard' | 'history' | 'settings'

export type Theme = 'light' | 'dark'

export type HistoryEntry = {
  id: number
  title: string
  source: string
  format: string
  completedAt: string
  thumbnailUrl: string | null
  contentUrl: string | null
}

export type ContentFormatOption = {
  format_id: string;
  extension: string;
  resolution: string | null;
  file_size_estimate_bytes: number | null;
  has_video: boolean;
  has_audio: boolean;
};

export type ContentOptions = {
  source: "youtube";
  title: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  max_estimated_size_bytes: number;
  formats: ContentFormatOption[];
};

export type ApiEnvelope = {
  success: boolean;
  result?: unknown;
  error?: {
    error_message?: unknown;
  } | null;
};