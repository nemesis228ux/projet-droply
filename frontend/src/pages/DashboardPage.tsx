import type { ContentOptions, HistoryEntry } from "@/types/app";
import { Clock3, Info } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ContentOptionsPanel } from "../components/content/ContentOptionsPanel";
import { HistoryItem } from "../components/history/HistoryItem";
import { UrlEntryForm } from "../components/UrlEntryForm";
import type { DownloadProgress } from "../lib/contentLinks";
import { downloadContent, getContentOptions } from "../lib/contentLinks";
import { addHistoryEntry, getHistoryEntries } from "../lib/historyStorage";
import { normalizeYouTubeContentUrl } from "../lib/youtubeContentUrl";

type DashboardPageProps = {
  url: string;
  onUrlChange: (value: string) => void;
  autoAnalyzeUrl: string | null;
  onAutoAnalyzeStarted: () => void;
};

export function DashboardPage({
  url,
  onUrlChange,
  autoAnalyzeUrl,
  onAutoAnalyzeStarted,
}: Readonly<DashboardPageProps>) {
  const [contentOptions, setContentOptions] = useState<ContentOptions | null>(
    null,
  );
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(
    null,
  );
  const [selectedFormatId, setSelectedFormatId] = useState("");
  const [downloadProgress, setDownloadProgress] =
    useState<DownloadProgress | null>(null);
  const [recentHistory, setRecentHistory] = useState<HistoryEntry[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const handledAutoAnalyzeUrl = useRef<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    getHistoryEntries()
      .then((entries) => {
        if (isCurrent) {
          setRecentHistory(entries.slice(0, 2));
        }
      })
      .catch(() => {
        if (isCurrent) {
          setHistoryError(
            "L’historique local est indisponible sur cet appareil.",
          );
        }
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const analyzeContent = useCallback(async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setDownloadError(null);
    setDownloadProgress(null);
    setSelectedFormatId("");
    setContentOptions(null);
    try {
      const options = await getContentOptions(url);
      setContentOptions(options);
    } catch (error) {
      setAnalysisError(
        error instanceof Error
          ? error.message
          : "L’analyse de cette vidéo a échoué.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  }, [url]);

  useEffect(() => {
    if (!autoAnalyzeUrl || handledAutoAnalyzeUrl.current === autoAnalyzeUrl) {
      return;
    }
    handledAutoAnalyzeUrl.current = autoAnalyzeUrl;
    onAutoAnalyzeStarted();
    void analyzeContent();
  }, [analyzeContent, autoAnalyzeUrl, onAutoAnalyzeStarted]);

  const downloadSelectedFormat = async () => {
    if (!selectedFormatId) {
      return;
    }
    const selectedFormat = contentOptions?.formats.find(
      (format) => format.format_id === selectedFormatId,
    );
    if (!contentOptions || !selectedFormat) {
      setDownloadError(
        "Le format sélectionné n’est plus disponible. Relancez l’analyse.",
      );
      return;
    }

    setDownloadingFormat(selectedFormatId);
    setDownloadError(null);
    setDownloadProgress(null);
    let downloadCompleted = false;
    try {
      await downloadContent(url, selectedFormatId, setDownloadProgress);
      downloadCompleted = true;
      try {
        const entry = await addHistoryEntry({
          title: contentOptions.title,
          source: new URL(url).hostname,
          format: `${selectedFormat.extension.toUpperCase()} · ${
            selectedFormat.resolution ??
            (selectedFormat.has_video ? "Vidéo" : "Audio")
          }`,
          completedAt: new Date().toISOString(),
          thumbnailUrl: contentOptions.thumbnail_url,
          contentUrl: normalizeYouTubeContentUrl(url),
        });
        setRecentHistory((entries) =>
          [entry, ...entries.filter((item) => item.id !== entry.id)].slice(
            0,
            2,
          ),
        );
        setHistoryError(null);
      } catch {
        setHistoryError(
          "Le téléchargement est terminé, mais l’historique local n’a pas pu être enregistré.",
        );
      }
    } catch (error) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : "Le téléchargement de cette vidéo a échoué.",
      );
    } finally {
      if (downloadCompleted) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 600);
        });
      }
      setDownloadingFormat(null);
    }
  };

  return (
    <div>
      <header className="mb-5">
        <span className="text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
          VOTRE ESPACE
        </span>
        <h1 className="mt-2 text-[24px] font-bold leading-tight tracking-[-1px] text-[#192338] dark:text-[#edf2fb] min-[651px]:text-[clamp(24px,3vw,31px)]">
          On commence par un lien ?
        </h1>
        <p className="mt-2 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
          Collez l’adresse d’un contenu que vous êtes autorisé à récupérer.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-2.75 min-[651px]:grid-cols-[minmax(0,1.2fr)_minmax(235px,0.8fr)] min-[981px]:grid-cols-[minmax(0,1.45fr)_minmax(260px,0.85fr)] min-[981px]:gap-3.75">
        <div className="relative overflow-hidden rounded-[13px] border border-[#e8edf4] bg-white p-4.75 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:p-6">
          <div className="pointer-events-none absolute -right-22.5 -top-22.5 size-52.5 rounded-full bg-[#edf4ff] dark:bg-[#202e49]" />
          <span className="relative text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
            NOUVELLE OPÉRATION
          </span>
          <h2 className="relative mt-2 text-xl font-bold tracking-[-0.55px] text-[#192338] dark:text-[#edf2fb]">
            Collez votre lien
          </h2>
          <p className="relative mb-4.75 mt-1.75 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
            Droply affichera les options disponibles pour cette source.
          </p>
          <UrlEntryForm
            value={url}
            onChange={(value) => {
              onUrlChange(value);
              setContentOptions(null);
              setSelectedFormatId("");
              setAnalysisError(null);
              setDownloadError(null);
              setDownloadProgress(null);
            }}
            onSubmit={analyzeContent}
            submitLabel={isAnalyzing ? "Analyse en cours…" : "Voir les options"}
            isSubmitting={isAnalyzing}
            disabled={isAnalyzing || downloadingFormat !== null}
          />
        </div>

        <aside className="rounded-[13px] border border-[#e8edf4] bg-white p-4 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:p-5.25">
          <span className="mb-3.75 grid size-8.5 place-items-center rounded-[10px] bg-[#2366f1]/10 text-[#2366f1] dark:text-[#78a5ff]">
            <Clock3 size={19} />
          </span>
          <span className="text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
            COMMENT ÇA MARCHE
          </span>
          <h2 className="mt-2 text-base font-bold tracking-[-0.55px] text-[#192338] dark:text-[#edf2fb]">
            Simple, du début à la fin.
          </h2>
          <ol className="my-3.25 grid gap-2.5 p-0 min-[651px]:my-4.5 min-[651px]:gap-3.5">
            {[
              "Collez un lien compatible",
              "Choisissez un format disponible",
              "Récupérez le fichier sur votre appareil",
            ].map((step, index) => (
              <li
                className="flex items-center gap-2.25 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]"
                key={step}
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-[7px] bg-[#2366f1]/10 text-base font-extrabold text-[#2366f1] dark:text-[#8eb0ff]">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="flex items-center gap-1.75 rounded-lg bg-[#fff8e9] p-2.25 text-base text-[#8a6924] dark:bg-[#3a3221] dark:text-[#e6ca82]">
            <Info size={15} className="shrink-0" /> Uniquement pour les contenus
            autorisés.
          </p>
        </aside>
      </section>

      {analysisError && (
        <p
          role="alert"
          className="mt-3.5 rounded-[10px] border border-[#f2c8c8] bg-[#fff6f6] p-3.25 text-base text-[#9b3434] dark:border-[#613737] dark:bg-[#321f24] dark:text-[#ffb4b4]"
        >
          {analysisError}
        </p>
      )}

      {contentOptions && (
        <ContentOptionsPanel
          contentOptions={contentOptions}
          selectedFormatId={selectedFormatId}
          onSelectedFormatChange={setSelectedFormatId}
          onDownload={() => void downloadSelectedFormat()}
          isDownloading={downloadingFormat !== null}
          downloadProgress={downloadProgress}
        />
      )}

      {downloadError && (
        <p
          role="alert"
          className="mt-3.5 rounded-[10px] border border-[#f2c8c8] bg-[#fff6f6] p-3.25 text-base text-[#9b3434] dark:border-[#613737] dark:bg-[#321f24] dark:text-[#ffb4b4]"
        >
          {downloadError}
        </p>
      )}

      <section className="mt-5.5 min-[651px]:mt-6.75">
        <div className="mb-2.5 flex items-end justify-between">
          <div>
            <h2 className="mt-1 text-base font-bold text-[#192338] dark:text-[#edf2fb]">
              Activité récente
            </h2>
          </div>
          <span className="rounded-full bg-[#f7f9fc] px-2 py-1 text-base font-semibold text-[#748197] dark:bg-[#171f2e] dark:text-[#a0aec2]">
            {recentHistory.length} récente(s)
          </span>
        </div>
        <div className="overflow-hidden rounded-[13px] border border-[#e8edf4] bg-white px-2.75 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:px-4.25">
          {recentHistory.length > 0 ? (
            recentHistory.map((entry) => (
              <HistoryItem entry={entry} key={entry.id} />
            ))
          ) : (
            <p className="py-5 text-center text-base text-[#748197] dark:text-[#a0aec2]">
              Aucun téléchargement réussi pour le moment.
            </p>
          )}
        </div>
        {historyError && (
          <output className="mt-2 text-base text-[#9b3434] dark:text-[#ffb4b4]">
            {historyError}
          </output>
        )}
      </section>
    </div>
  );
}
