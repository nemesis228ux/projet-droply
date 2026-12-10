import type { ApiEnvelope, ContentOptions } from "@/types/app";

export type DownloadProgress = {
  loaded: number;
  total: number | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getApiBaseUrl(): string {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
  if (!apiBaseUrl) {
    throw new Error("L’API n’est pas configurée pour cette application.");
  }
  return apiBaseUrl;
}

function getErrorMessage(payload: unknown): string | null {
  if (!isRecord(payload) || !isRecord(payload.error)) {
    return null;
  }
  const message = payload.error.error_message;
  return typeof message === "string" ? message : null;
}

export function isContentOptions(value: unknown): value is ContentOptions {
  if (!isRecord(value) || value.source !== "youtube") {
    return false;
  }

  let hasSafeThumbnailUrl = value.thumbnail_url === null;
  if (typeof value.thumbnail_url === "string") {
    try {
      const thumbnailUrl = new URL(value.thumbnail_url);
      hasSafeThumbnailUrl =
        value.thumbnail_url.length <= 2048 &&
        thumbnailUrl.protocol === "https:" &&
        thumbnailUrl.hostname === "i.ytimg.com" &&
        thumbnailUrl.pathname.length > 1 &&
        thumbnailUrl.username === "" &&
        thumbnailUrl.password === "" &&
        (thumbnailUrl.port === "" || thumbnailUrl.port === "443");
    } catch {
      hasSafeThumbnailUrl = false;
    }
  }

  return (
    typeof value.title === "string" &&
    hasSafeThumbnailUrl &&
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
  const apiBaseUrl = getApiBaseUrl();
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

function getDownloadFilename(contentDisposition: string | null): string {
  const sanitizeFilename = (filename: string) =>
    [...filename]
      .filter(
        (character) =>
          character !== "/" &&
          character !== "\\" &&
          character.charCodeAt(0) >= 0x20 &&
          character.charCodeAt(0) !== 0x7f,
      )
      .join("_");
  const encodedName = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encodedName) {
    try {
      return sanitizeFilename(decodeURIComponent(encodedName));
    } catch {
      return "droply-download";
    }
  }

  const fallbackName = contentDisposition?.match(/filename="([^"]+)"/i)?.[1];
  return fallbackName ? sanitizeFilename(fallbackName) : "droply-download";
}

export async function downloadContent(
  url: string,
  formatId: string,
  onProgress?: (progress: DownloadProgress) => void,
): Promise<void> {
  const { file, status, contentType, contentDisposition } =
    await new Promise<{
      file: Blob;
      status: number;
      contentType: string;
      contentDisposition: string | null;
    }>((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("POST", `${getApiBaseUrl()}/content-links/download`);
      request.responseType = "blob";
      request.setRequestHeader("Content-Type", "application/json");
      request.onprogress = (event) => {
        const contentLength = Number(
          request.getResponseHeader("Content-Length"),
        );
        const headerTotal =
          Number.isFinite(contentLength) && contentLength > 0
            ? contentLength
            : null;
        onProgress?.({
          loaded: event.loaded,
          total:
            event.lengthComputable && event.total > 0
              ? event.total
              : headerTotal,
        });
      };
      request.onerror = () => {
        reject(new Error("Le téléchargement de cette vidéo a échoué."));
      };
      request.onabort = () => {
        reject(new Error("Le téléchargement de cette vidéo a été interrompu."));
      };
      request.onload = () => {
        if (!(request.response instanceof Blob)) {
          reject(new Error("L’API a renvoyé une réponse invalide."));
          return;
        }
        resolve({
          file: request.response,
          status: request.status,
          contentType: request.getResponseHeader("Content-Type") ?? "",
          contentDisposition: request.getResponseHeader("Content-Disposition"),
        });
      };
      request.send(JSON.stringify({ url, format_id: formatId }));
    });

  if (
    status < 200 ||
    status >= 300 ||
    contentType.toLowerCase().includes("application/json")
  ) {
    let payload: unknown;
    try {
      payload = JSON.parse(await file.text());
    } catch {
      throw new Error("Le téléchargement de cette vidéo a échoué.");
    }
    throw new Error(
      getErrorMessage(payload) ??
        "Le téléchargement de cette vidéo a échoué.",
    );
  }

  if (file.size === 0 || file.size > 100_000_000) {
    throw new Error("Le fichier reçu dépasse les limites de téléchargement.");
  }
  onProgress?.({ loaded: file.size, total: file.size });

  const objectUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = getDownloadFilename(
    contentDisposition,
  );
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
