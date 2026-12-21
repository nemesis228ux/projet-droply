import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const config = JSON.parse(
  await readFile(new URL("../vercel.json", import.meta.url), "utf8"),
);

test("PWA entry files are revalidated after deployments", () => {
  for (const path of ["/service-worker.js", "/manifest.webmanifest"]) {
    const rule = config.headers.find((entry) => entry.source === path);
    assert.ok(rule, `Missing cache header rule for ${path}`);

    const cacheControl = rule.headers.find(
      (header) => header.key.toLowerCase() === "cache-control",
    );
    assert.equal(
      cacheControl?.value,
      "no-cache, no-store, must-revalidate",
    );
  }
});
