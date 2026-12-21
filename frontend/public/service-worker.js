const CACHE_NAME = "droply-shell-v1";
const CACHE_PREFIX = "droply-shell-";
const APP_SHELL_PATH = "/";
const PRECACHE_PATHS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/droply-icon.svg",
  "/favicon.svg",
];
const STATIC_ASSET_PATH = /^\/assets\/[^/]+\.(?:js|css|woff2?|ttf|otf)$/;

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShell());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(activateWorker());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (
    request.method !== "GET" ||
    requestUrl.origin !== self.location.origin ||
    request.headers.has("range")
  ) {
    return;
  }

  if (STATIC_ASSET_PATH.test(requestUrl.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (
    requestUrl.pathname === "/manifest.webmanifest" ||
    requestUrl.pathname === "/droply-icon.svg" ||
    requestUrl.pathname === "/favicon.svg"
  ) {
    event.respondWith(cacheFirst(request));
  }
});

async function precacheShell() {
  const cache = await caches.open(CACHE_NAME);
  const shellResponse = await fetch(APP_SHELL_PATH, { cache: "reload" });
  if (!shellResponse.ok) {
    throw new Error("Unable to cache the application shell.");
  }
  await cache.put(APP_SHELL_PATH, shellResponse.clone());
  await cache.put("/index.html", shellResponse.clone());

  const html = await shellResponse.text();
  const assetPaths = new Set(PRECACHE_PATHS.slice(2));
  const assetPattern = /(?:src|href)=["']([^"']+)["']/g;
  let match;
  while ((match = assetPattern.exec(html)) !== null) {
    const assetUrl = new URL(match[1], self.location.origin);
    if (
      assetUrl.origin === self.location.origin &&
      STATIC_ASSET_PATH.test(assetUrl.pathname)
    ) {
      assetPaths.add(assetUrl.pathname);
    }
  }

  const fontPaths = new Set();
  await Promise.all(
    [...assetPaths].map(async (path) => {
      const response = await fetch(path, { cache: "reload" });
      if (response.ok) {
        const content = path.endsWith(".css")
          ? await response.clone().text()
          : "";
        await cache.put(path, response);
        const fontPattern = /url\(["']?([^"')]+)["']?\)/g;
        let fontMatch;
        while ((fontMatch = fontPattern.exec(content)) !== null) {
          const fontUrl = new URL(
            fontMatch[1],
            new URL(path, self.location.origin),
          );
          if (
            fontUrl.origin === self.location.origin &&
            STATIC_ASSET_PATH.test(fontUrl.pathname)
          ) {
            fontPaths.add(fontUrl.pathname);
          }
        }
      }
    }),
  );
  await Promise.all(
    [...fontPaths].map(async (path) => {
      const response = await fetch(path, { cache: "reload" });
      if (response.ok) {
        await cache.put(path, response);
      }
    }),
  );
}

async function activateWorker() {
  const cacheNames = await caches.keys();
  await Promise.all(
    cacheNames
      .filter(
        (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
      )
      .map((name) => caches.delete(name)),
  );
  await self.clients.claim();
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(request);
  if (cachedResponse) {
    return cachedResponse;
  }

  const networkResponse = await fetch(request);
  if (networkResponse.ok) {
    await cache.put(request, networkResponse.clone());
  }
  return networkResponse;
}

async function networkFirstNavigation(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(CACHE_NAME);
    return (
      (await cache.match(request)) ||
      (await cache.match(APP_SHELL_PATH)) ||
      Response.error()
    );
  }
}
