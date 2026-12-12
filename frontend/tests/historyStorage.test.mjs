import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import test from "node:test";
import {
  addHistoryEntry,
  deleteHistoryEntry,
  getHistoryEntries,
} from "../src/lib/historyStorage.ts";
import { normalizeYouTubeContentUrl } from "../src/lib/youtubeContentUrl.ts";

test("history entries persist, sort by completion time, and can be deleted", async () => {
  const olderEntry = await addHistoryEntry({
    title: "Older video",
    source: "youtube.com",
    format: "MP4 · 720p",
    completedAt: "2026-12-11T09:00:00.000Z",
    thumbnailUrl: "https://i.ytimg.com/vi/older/video.jpg",
    contentUrl: "https://www.youtube.com/watch?v=AbCdEf12345",
  });
  const newerEntry = await addHistoryEntry({
    title: "Newer video",
    source: "youtu.be",
    format: "WEBM · 1080p",
    completedAt: "2026-12-12T09:00:00.000Z",
    thumbnailUrl: null,
    contentUrl: null,
  });

  const legacyDatabase = await new Promise((resolve, reject) => {
    const request = indexedDB.open("droply-local", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const legacyTransaction = legacyDatabase.transaction("history", "readwrite");
  const legacyWrite = new Promise((resolve, reject) => {
    legacyTransaction.oncomplete = resolve;
    legacyTransaction.onerror = () => reject(legacyTransaction.error);
  });
  legacyTransaction.objectStore("history").add({
    title: "Legacy video",
    source: "youtube.com",
    format: "MP4 · 480p",
    completedAt: "2026-12-10T09:00:00.000Z",
  });
  await legacyWrite;
  legacyDatabase.close();

  const entriesWithLegacy = await getHistoryEntries();
  const legacyEntry = entriesWithLegacy.find(
    (entry) => entry.title === "Legacy video",
  );
  assert.ok(legacyEntry);
  assert.equal(
    legacyEntry.thumbnailUrl,
    null,
  );
  assert.equal(legacyEntry.contentUrl, null);

  const moduleAfterReload = await import(
    `${new URL("../src/lib/historyStorage.ts", import.meta.url).href}?reload`
  );
  const reloadedEntries = await moduleAfterReload.getHistoryEntries();
  assert.deepEqual(reloadedEntries.slice(0, 2), [newerEntry, olderEntry]);
  assert.equal(
    reloadedEntries.find((entry) => entry.title === "Legacy video")
      ?.thumbnailUrl,
    null,
  );

  await deleteHistoryEntry(newerEntry.id);

  assert.deepEqual(await getHistoryEntries(), [olderEntry, legacyEntry]);
});

test("history storage rejects a full source URL", async () => {
  await assert.rejects(
    addHistoryEntry({
      title: "Video",
      source: "https://youtube.com/watch?v=private-token",
      format: "MP4 · 720p",
      completedAt: "2026-12-12T09:00:00.000Z",
      thumbnailUrl: null,
      contentUrl: null,
    }),
    /métadonnées.*invalides/i,
  );
});

test("history storage rejects unapproved thumbnail URLs", async () => {
  await assert.rejects(
    addHistoryEntry({
      title: "Video",
      source: "youtube.com",
      format: "MP4 · 720p",
      completedAt: "2026-12-12T09:00:00.000Z",
      thumbnailUrl: "https://evil.example/thumbnail.jpg",
      contentUrl: null,
    }),
    /métadonnées.*invalides/i,
  );
});

test("normalizes supported YouTube video URLs without extra parameters", () => {
  assert.equal(
    normalizeYouTubeContentUrl(
      "https://www.youtube.com/watch?v=AbCdEf12345&si=tracking-token",
    ),
    "https://www.youtube.com/watch?v=AbCdEf12345",
  );
  assert.equal(
    normalizeYouTubeContentUrl("https://youtu.be/AbCdEf12345?feature=shared"),
    "https://www.youtube.com/watch?v=AbCdEf12345",
  );
  assert.equal(
    normalizeYouTubeContentUrl(
      "https://www.youtube.com/shorts/AbCdEf12345?feature=share",
    ),
    "https://www.youtube.com/watch?v=AbCdEf12345",
  );
  assert.equal(
    normalizeYouTubeContentUrl(
      "https://youtube.com.evil.example/watch?v=AbCdEf12345",
    ),
    null,
  );
  assert.equal(
    normalizeYouTubeContentUrl(
      "https://user@youtube.com/watch?v=AbCdEf12345",
    ),
    null,
  );
});

test("history storage reports when IndexedDB is unavailable", async () => {
  const originalIndexedDb = globalThis.indexedDB;
  Object.defineProperty(globalThis, "indexedDB", {
    configurable: true,
    value: undefined,
  });

  try {
    const storageWithoutIndexedDb = await import(
      `${new URL("../src/lib/historyStorage.ts", import.meta.url).href}?unavailable`
    );
    await assert.rejects(
      storageWithoutIndexedDb.getHistoryEntries(),
      /stockage local n’est pas disponible/i,
    );
  } finally {
    Object.defineProperty(globalThis, "indexedDB", {
      configurable: true,
      value: originalIndexedDb,
    });
  }
});
