import type { HistoryEntry } from "../types/app";
import { isSafeThumbnailUrl } from "./safeThumbnailUrl.ts";
import { normalizeYouTubeContentUrl } from "./youtubeContentUrl.ts";

export type NewHistoryEntry = Omit<HistoryEntry, "id">;

const DATABASE_NAME = "droply-local";
const DATABASE_VERSION = 1;
const STORE_NAME = "history";

let databasePromise: Promise<IDBDatabase> | null = null;

function openHistoryDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(
      new Error("Le stockage local n’est pas disponible dans ce navigateur."),
    );
  }
  if (databasePromise) {
    return databasePromise;
  }

  databasePromise = new Promise((resolve, reject) => {
    let wasBlocked = false;
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true,
        });
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      if (wasBlocked) {
        database.close();
        return;
      }
      database.onversionchange = () => {
        database.close();
        databasePromise = null;
      };
      resolve(database);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(
        new Error("Impossible d’ouvrir l’historique local sur cet appareil."),
      );
    };
    request.onblocked = () => {
      wasBlocked = true;
      databasePromise = null;
      reject(
        new Error(
          "L’historique local est bloqué par un autre onglet. Fermez-le puis réessayez.",
        ),
      );
    };
  });

  return databasePromise;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("La requête IndexedDB a échoué."));
  });
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () =>
      reject(
        transaction.error ?? new Error("La transaction IndexedDB a échoué."),
      );
    transaction.onerror = () =>
      reject(
        transaction.error ?? new Error("La transaction IndexedDB a échoué."),
      );
  });
}

function normalizeHistoryEntry(value: unknown): HistoryEntry | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const entry = value as Record<string, unknown>;
  const thumbnailUrl =
    entry.thumbnailUrl === undefined ? null : entry.thumbnailUrl;
  const contentUrl =
    entry.contentUrl === undefined ? null : entry.contentUrl;
  if (
    typeof entry.id !== "number" ||
    !Number.isSafeInteger(entry.id) ||
    typeof entry.title !== "string" ||
    entry.title.length === 0 ||
    entry.title.length > 200 ||
    typeof entry.source !== "string" ||
    entry.source.length === 0 ||
    entry.source.length > 253 ||
    /[/:?#@]/.test(entry.source) ||
    typeof entry.format !== "string" ||
    entry.format.length === 0 ||
    entry.format.length > 80 ||
    typeof entry.completedAt !== "string" ||
    !Number.isFinite(Date.parse(entry.completedAt)) ||
    (thumbnailUrl !== null && !isSafeThumbnailUrl(thumbnailUrl)) ||
    (contentUrl !== null && typeof contentUrl !== "string") ||
    (typeof contentUrl === "string" &&
      normalizeYouTubeContentUrl(contentUrl) !== contentUrl)
  ) {
    return null;
  }

  return {
    id: entry.id,
    title: entry.title,
    source: entry.source,
    format: entry.format,
    completedAt: entry.completedAt,
    thumbnailUrl,
    contentUrl,
  };
}

function validateNewEntry(entry: NewHistoryEntry): void {
  if (
    typeof entry.title !== "string" ||
    entry.title.trim().length === 0 ||
    entry.title.length > 200 ||
    typeof entry.source !== "string" ||
    entry.source.length === 0 ||
    entry.source.length > 253 ||
    /[/:?#@]/.test(entry.source) ||
    typeof entry.format !== "string" ||
    entry.format.length === 0 ||
    entry.format.length > 80 ||
    !Number.isFinite(Date.parse(entry.completedAt)) ||
    (entry.thumbnailUrl !== null &&
      !isSafeThumbnailUrl(entry.thumbnailUrl)) ||
    (entry.contentUrl !== null &&
      normalizeYouTubeContentUrl(entry.contentUrl) !== entry.contentUrl)
  ) {
    throw new Error("Les métadonnées de l’historique sont invalides.");
  }
}

export async function getHistoryEntries(): Promise<HistoryEntry[]> {
  const database = await openHistoryDatabase();
  const transaction = database.transaction(STORE_NAME, "readonly");
  const completion = transactionComplete(transaction);
  const [entries] = await Promise.all([
    requestResult<unknown[]>(transaction.objectStore(STORE_NAME).getAll()),
    completion,
  ]);

  const normalizedEntries: HistoryEntry[] = [];
  for (const entry of entries) {
    const normalizedEntry = normalizeHistoryEntry(entry);
    if (!normalizedEntry) {
      throw new Error("L’historique local contient des données invalides.");
    }
    normalizedEntries.push(normalizedEntry);
  }

  return normalizedEntries.sort(
    (left, right) =>
      Date.parse(right.completedAt) - Date.parse(left.completedAt),
  );
}

export async function addHistoryEntry(
  entry: NewHistoryEntry,
): Promise<HistoryEntry> {
  validateNewEntry(entry);
  const database = await openHistoryDatabase();
  const transaction = database.transaction(STORE_NAME, "readwrite");
  const completion = transactionComplete(transaction);
  const [key] = await Promise.all([
    requestResult<IDBValidKey>(transaction.objectStore(STORE_NAME).add(entry)),
    completion,
  ]);

  if (typeof key !== "number" || !Number.isSafeInteger(key)) {
    throw new TypeError("IndexedDB n’a pas renvoyé un identifiant valide.");
  }

  return { ...entry, id: key };
}

export async function deleteHistoryEntry(id: number): Promise<void> {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("L’identifiant de l’entrée est invalide.");
  }
  const database = await openHistoryDatabase();
  const transaction = database.transaction(STORE_NAME, "readwrite");
  const completion = transactionComplete(transaction);
  transaction.objectStore(STORE_NAME).delete(id);
  await completion;
}
