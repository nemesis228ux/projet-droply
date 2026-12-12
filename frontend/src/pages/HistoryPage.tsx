import { Info, ListVideo, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HistoryItem } from "../components/history/HistoryItem";
import {
  deleteHistoryEntry,
  getHistoryEntries,
} from "../lib/historyStorage";
import type { HistoryEntry } from "../types/app";

type HistoryPageProps = {
  onReuse: (url: string) => void;
};

export function HistoryPage({ onReuse }: Readonly<HistoryPageProps>) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [search, setSearch] = useState("");
  const [formatFilter, setFormatFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setEntries(await getHistoryEntries());
    } catch {
      setError(
        "L’historique local est indisponible. Vérifiez les réglages de stockage de votre navigateur puis réessayez.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isCurrent = true;
    getHistoryEntries()
      .then((historyEntries) => {
        if (isCurrent) {
          setEntries(historyEntries);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isCurrent) {
          setError(
            "L’historique local est indisponible. Vérifiez les réglages de stockage de votre navigateur puis réessayez.",
          );
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const formats = useMemo(
    () => [...new Set(entries.map((entry) => entry.format))].sort(),
    [entries],
  );
  const visibleEntries = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr");
    return entries.filter((entry) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        `${entry.title} ${entry.source} ${entry.format}`
          .toLocaleLowerCase("fr")
          .includes(normalizedSearch);
      return (
        matchesSearch &&
        (formatFilter === "all" || entry.format === formatFilter)
      );
    });
  }, [entries, formatFilter, search]);

  const handleDelete = async (id: number) => {
    setError(null);
    setIsDeleting(true);
    try {
      await deleteHistoryEntry(id);
      setEntries((currentEntries) =>
        currentEntries.filter((entry) => entry.id !== id),
      );
    } catch {
      setError("Impossible de supprimer cette entrée de l’historique local.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="grid gap-3.5">
      <header className="mb-1.25">
        <span className="text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
          VOTRE ACTIVITÉ
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-[-1px] text-[#192338] dark:text-[#edf2fb]">
          Historique
        </h1>
        <p className="mt-2 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
          Retrouvez ici les téléchargements terminés sur cet appareil.
        </p>
      </header>

      <div className="flex items-center gap-2.75 rounded-[11px] border border-[#e8edf4] bg-white p-3.5 dark:border-[#2b374a] dark:bg-[#171f2e] max-[650px]:flex-wrap max-[650px]:p-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[#2366f1]/10 text-[#2366f1] dark:text-[#78a5ff]">
          <ListVideo size={20} />
        </span>
        <div>
          <strong className="text-base text-[#192338] dark:text-[#edf2fb]">
            {entries.length} téléchargement(s) enregistré(s)
          </strong>
          <p className="mt-1 text-base text-[#748197] dark:text-[#a0aec2]">
            Ces métadonnées sont conservées uniquement dans ce navigateur.
          </p>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,auto)]">
        <label className="relative block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#748197]"
            size={17}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher dans l’historique"
            aria-label="Rechercher dans l’historique"
            className="min-h-11 w-full rounded-[9px] border border-[#e8edf4] bg-white pl-9 pr-3 text-base text-[#192338] outline-none focus-visible:border-[#2366f1] focus-visible:ring-2 focus-visible:ring-[#2366f1]/20 dark:border-[#2b374a] dark:bg-[#171f2e] dark:text-[#edf2fb]"
          />
        </label>
        <label className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 text-base text-[#748197] dark:text-[#a0aec2]">
          <span>Format</span>
          <select
            value={formatFilter}
            onChange={(event) => setFormatFilter(event.target.value)}
            aria-label="Filtrer par format"
            className="min-h-11 min-w-0 rounded-[9px] border border-[#e8edf4] bg-white px-2.5 text-base text-[#192338] outline-none focus-visible:border-[#2366f1] focus-visible:ring-2 focus-visible:ring-[#2366f1]/20 dark:border-[#2b374a] dark:bg-[#171f2e] dark:text-[#edf2fb]"
          >
            <option value="all">Tous</option>
            {formats.map((format) => (
              <option value={format} key={format}>
                {format}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-[9px] border border-[#f2c8c8] bg-[#fff6f6] p-3 text-base text-[#9b3434] dark:border-[#613737] dark:bg-[#321f24] dark:text-[#ffb4b4]"
          role="alert"
        >
          <span>{error}</span>
          {!isLoading && (
            <button
              type="button"
              onClick={() => void loadHistory()}
              className="rounded-md px-2 py-1 font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2366f1]"
            >
              Réessayer
            </button>
          )}
        </div>
      )}

      <div
        className="overflow-hidden rounded-[13px] border border-[#e8edf4] bg-white px-2.5 dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:px-4.25"
        aria-live="polite"
      >
        {isLoading ? (
          <p className="py-8 text-center text-base text-[#748197] dark:text-[#a0aec2]">
            Chargement de l’historique…
          </p>
        ) : error ? null : entries.length === 0 ? (
          <p className="py-8 text-center text-base text-[#748197] dark:text-[#a0aec2]">
            Aucun téléchargement terminé n’a encore été enregistré.
          </p>
        ) : visibleEntries.length === 0 ? (
          <p className="py-8 text-center text-base text-[#748197] dark:text-[#a0aec2]">
            Aucun résultat ne correspond à votre recherche.
          </p>
        ) : (
          visibleEntries.map((entry) => (
            <HistoryItem
              entry={entry}
              key={entry.id}
              onReuse={onReuse}
              onDelete={(id) => void handleDelete(id)}
              deleteDisabled={isDeleting}
            />
          ))
        )}
      </div>

      <div className="flex items-start gap-2.25 rounded-[9px] border border-[#2366f1]/20 bg-[#2366f1]/6 px-3.5 py-3 text-[#2366f1]">
        <Info className="mt-px shrink-0" size={17} aria-hidden="true" />
        <p className="text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
          Seuls le titre, le domaine, le format et la date des téléchargements
          réussis, ainsi qu’un lien YouTube normalisé pour les relancer, sont
          gardés ici. Le lien reste local et n’est envoyé au serveur qu’après
          une action de votre part; les fichiers ne sont pas conservés.
        </p>
      </div>
    </section>
  );
}
