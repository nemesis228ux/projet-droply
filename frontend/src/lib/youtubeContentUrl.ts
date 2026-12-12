const MAX_CONTENT_URL_LENGTH = 2048;
const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);

export function normalizeYouTubeContentUrl(value: unknown): string | null {
  if (
    typeof value !== "string" ||
    value.length > MAX_CONTENT_URL_LENGTH ||
    value.trim() !== value
  ) {
    return null;
  }

  try {
    const parsedUrl = new URL(value);
    const hostname = parsedUrl.hostname.toLowerCase().replace(/\.$/, "");
    if (
      parsedUrl.protocol !== "https:" ||
      !YOUTUBE_HOSTS.has(hostname) ||
      parsedUrl.username !== "" ||
      parsedUrl.password !== "" ||
      (parsedUrl.port !== "" && parsedUrl.port !== "443")
    ) {
      return null;
    }

    const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
    let videoId: string | null = null;
    if (hostname === "youtu.be") {
      videoId = pathSegments[0] ?? null;
    } else if (parsedUrl.pathname === "/watch") {
      videoId = parsedUrl.searchParams.get("v");
    } else if (
      ["shorts", "embed", "live", "v"].includes(pathSegments[0] ?? "")
    ) {
      videoId = pathSegments[1] ?? null;
    }

    if (!videoId || !YOUTUBE_VIDEO_ID_PATTERN.test(videoId)) {
      return null;
    }

    return `https://www.youtube.com/watch?v=${videoId}`;
  } catch {
    return null;
  }
}
