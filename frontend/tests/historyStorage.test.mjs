import "fake-indexeddb/auto";
import assert from "node:assert/strict";
import test from "node:test";
import {
  addHistoryEntry,
  deleteHistoryEntry,
  getHistoryEntries,
} from "../src/lib/historyStorage.ts";

test("history entries persist, sort by completion time, and can be deleted", async () => {
  const olderEntry = await addHistoryEntry({
    title: "Older video",
    source: "youtube.com",
    format: "MP4 · 720p",
    completedAt: "2026-12-11T09:00:00.000Z",
  });
  const newerEntry = await addHistoryEntry({
    title: "Newer video",
    source: "youtu.be",
    format: "WEBM · 1080p",
    completedAt: "2026-12-12T09:00:00.000Z",
  });

  const moduleAfterReload = await import(
    `${new URL("../src/lib/historyStorage.ts", import.meta.url).href}?reload`
  );
  assert.deepEqual(await moduleAfterReload.getHistoryEntries(), [
    newerEntry,
    olderEntry,
  ]);

  await deleteHistoryEntry(newerEntry.id);

  assert.deepEqual(await getHistoryEntries(), [olderEntry]);
});

test("history storage rejects a full source URL", async () => {
  await assert.rejects(
    addHistoryEntry({
      title: "Video",
      source: "https://youtube.com/watch?v=private-token",
      format: "MP4 · 720p",
      completedAt: "2026-12-12T09:00:00.000Z",
    }),
    /métadonnées.*invalides/i,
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
