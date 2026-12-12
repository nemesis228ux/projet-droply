const MAX_THUMBNAIL_URL_LENGTH = 2048;
const YOUTUBE_THUMBNAIL_HOST = "i.ytimg.com";

export function isSafeThumbnailUrl(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length > MAX_THUMBNAIL_URL_LENGTH ||
    value.trim() !== value
  ) {
    return false;
  }

  try {
    const thumbnailUrl = new URL(value);
    return (
      thumbnailUrl.protocol === "https:" &&
      thumbnailUrl.hostname === YOUTUBE_THUMBNAIL_HOST &&
      thumbnailUrl.pathname.length > 1 &&
      thumbnailUrl.username === "" &&
      thumbnailUrl.password === "" &&
      (thumbnailUrl.port === "" || thumbnailUrl.port === "443")
    );
  } catch {
    return false;
  }
}
