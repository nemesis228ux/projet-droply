import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";

const publicDirectory = new URL("../public/", import.meta.url);

test("PWA manifest declares an installable standalone app and icon", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("manifest.webmanifest", publicDirectory), "utf8"),
  );

  assert.equal(manifest.name, "Droply — vos contenus, tout simplement");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.deepEqual(manifest.icons[0], {
    src: "/droply-icon.svg",
    sizes: "any",
    type: "image/svg+xml",
    purpose: "any maskable",
  });
});

test("service worker precaches only app shell assets and bypasses API/downloads", async () => {
  const source = await readFile(
    new URL("service-worker.js", publicDirectory),
    "utf8",
  );
  const listeners = new Map();
  const cacheEntries = new Map();
  const cache = {
    match: async (request) =>
      cacheEntries.get(
        typeof request === "string" ? request : new URL(request.url).pathname,
      ),
    put: async (request, response) => {
      cacheEntries.set(
        typeof request === "string" ? request : new URL(request.url).pathname,
        response,
      );
    },
  };
  const fetchCalls = [];
  const context = {
    URL,
    Response,
    Promise,
    Set,
    caches: {
      open: async () => cache,
      keys: async () => ["droply-shell-v0", "unrelated-cache"],
      delete: async (name) => {
        cacheEntries.delete(name);
        return true;
      },
    },
    fetch: async (request) => {
      const path =
        typeof request === "string"
          ? request
          : new URL(request.url).pathname;
      fetchCalls.push(path);
      if (path === "/") {
        return new Response(
          '<script type="module" src="/assets/app.js"></script><link rel="stylesheet" href="/assets/app.css">',
          { status: 200, headers: { "Content-Type": "text/html" } },
        );
      }
      return new Response(
        path === "/assets/app.css"
          ? 'body{font-family:Droply} @font-face{src:url("/assets/droply.woff2")}'
          : `static:${path}`,
        { status: 200 },
      );
    },
    self: {
      location: { origin: "https://droply.example" },
      clients: { claim: async () => undefined },
      addEventListener: (type, callback) => listeners.set(type, callback),
      skipWaiting: async () => undefined,
    },
  };
  runInNewContext(source, context);

  let installPromise;
  listeners.get("install")({ waitUntil: (promise) => (installPromise = promise) });
  await installPromise;
  assert.deepEqual(
    [...cacheEntries.keys()].sort(),
    [
      "/",
      "/droply-icon.svg",
      "/favicon.svg",
      "/index.html",
      "/manifest.webmanifest",
      "/assets/app.css",
      "/assets/app.js",
      "/assets/droply.woff2",
    ].sort(),
  );

  const bypassCache = (request) => {
    let respondWithCalled = false;
    listeners.get("fetch")({
      request,
      respondWith: () => {
        respondWithCalled = true;
      },
    });
    assert.equal(respondWithCalled, false);
  };
  bypassCache(
    new Request("https://droply.example/api/v1/content-links/download", {
      method: "POST",
    }),
  );
  bypassCache(new Request("https://droply.example/api/v1/health"));
  bypassCache(
    new Request("https://droply.example/downloads/private-video.mp4"),
  );
  bypassCache(new Request("https://i.ytimg.com/vi/video/thumbnail.jpg"));
  bypassCache(
    new Request("https://droply.example/assets/private.mp4", {
      headers: { Range: "bytes=0-100" },
    }),
  );
  assert.equal(
    fetchCalls.some((path) => path.startsWith("/api/")),
    false,
  );
});

test("offline SPA navigation falls back to the cached application shell", async () => {
  const source = await readFile(
    new URL("service-worker.js", publicDirectory),
    "utf8",
  );
  const listeners = new Map();
  const shellResponse = new Response("<main>Droply</main>");
  const context = {
    URL,
    Response,
    Promise,
    Set,
    caches: {
      open: async () => ({
        match: async (request) =>
          request === "/"
            ? shellResponse
            : undefined,
      }),
    },
    fetch: async () => {
      throw new Error("offline");
    },
    self: {
      location: { origin: "https://droply.example" },
      clients: { claim: async () => undefined },
      addEventListener: (type, callback) => listeners.set(type, callback),
      skipWaiting: async () => undefined,
    },
  };
  runInNewContext(source, context);

  let navigationResponse;
  listeners.get("fetch")({
    request: {
      url: "https://droply.example/history",
      method: "GET",
      mode: "navigate",
      headers: new Headers(),
    },
    respondWith: (promise) => {
      navigationResponse = promise;
    },
  });

  assert.equal(await (await navigationResponse).text(), "<main>Droply</main>");
});
