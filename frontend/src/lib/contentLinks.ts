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
  duration_seconds: number | null;
  max_estimated_size_bytes: number;
  formats: ContentFormatOption[];
};

type ApiEnvelope = {
  success: boolean;
  result?: unknown;
  error?: {
    error_message?: unknown;
  } | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isContentOptions(value: unknown): value is ContentOptions {
  if (!isRecord(value) || value.source !== "youtube") {
    return false;
  }

  return (
    typeof value.title === "string" &&
    typeof value.max_estimated_size_bytes === "number" &&
    Number.isFinite(value.max_estimated_size_bytes) &&
    (value.duration_seconds === null ||
      typeof value.duration_seconds === "number") &&
    Array.isArray(value.formats) &&
    value.formats.every(
      (format) =>
        isRecord(format) &&
        typeof format.format_id === "string" &&
        typeof format.extension === "string" &&
        ["mp4", "webm", "m4a", "3gp"].includes(format.extension) &&
        (format.resolution === null ||
          typeof format.resolution === "string") &&
        (format.file_size_estimate_bytes === null ||
          (typeof format.file_size_estimate_bytes === "number" &&
            Number.isFinite(format.file_size_estimate_bytes))) &&
        typeof format.has_video === "boolean" &&
        typeof format.has_audio === "boolean",
    )
  );
}

export async function getContentOptions(url: string): Promise<ContentOptions> {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
  if (!apiBaseUrl) {
    throw new Error("L’API n’est pas configurée pour cette application.");
  }

  const response = await fetch(`${apiBaseUrl}/content-links/options`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  let payload: ApiEnvelope;
  try {
    payload = (await response.json()) as ApiEnvelope;
  } catch {
    throw new Error("L’API a renvoyé une réponse invalide.");
  }

  if (!response.ok || !isRecord(payload) || payload.success !== true) {
    const message = isRecord(payload) && isRecord(payload.error)
      ? payload.error.error_message
      : null;
    throw new Error(
      typeof message === "string"
        ? message
        : "Les options de cette vidéo sont momentanément indisponibles.",
    );
  }

  if (!isContentOptions(payload.result)) {
    throw new Error("L’API a renvoyé des options invalides.");
  }

  return payload.result;
}
