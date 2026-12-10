import { ArrowRight, Download, LoaderCircle } from "lucide-react";
import { Button } from "../ui/button";
import { ContentThumbnail } from "./ContentThumbnail";
import { ContentFormatSelect } from "./ContentFormatSelect";
import type { DownloadProgress } from "../../lib/contentLinks";
import type { ContentOptions } from "@/types/app";

type ContentOptionsPanelProps = {
  contentOptions: ContentOptions;
  selectedFormatId: string;
  onSelectedFormatChange: (formatId: string) => void;
  onDownload: () => void;
  isDownloading: boolean;
  downloadProgress: DownloadProgress | null;
};

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function getDownloadPercent(progress: DownloadProgress): number | null {
  if (!progress.total) {
    return null;
  }
  return Math.min(100, Math.floor((progress.loaded / progress.total) * 100));
}

export function ContentOptionsPanel({
  contentOptions,
  selectedFormatId,
  onSelectedFormatChange,
  onDownload,
  isDownloading,
  downloadProgress,
}: Readonly<ContentOptionsPanelProps>) {
  const downloadPercent = downloadProgress
    ? getDownloadPercent(downloadProgress)
    : null;

  return (
    <section className="mt-3.5 rounded-[12px] border border-[#ccebdc] bg-[#f5fcf8] p-3.25 dark:border-[#24523f] dark:bg-[#1c302a]">
      <div className="grid gap-3 sm:grid-cols-[13rem_minmax(0,1fr)]">
        <ContentThumbnail
          src={contentOptions.thumbnail_url}
          title={contentOptions.title}
        />
        <div className="flex items-start gap-2.75">
          <span className="grid size-7.5 shrink-0 place-items-center rounded-[9px] bg-[#dff5e9] text-[#16835d]">
            <ArrowRight size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <strong className="text-base text-[#192338] dark:text-[#edf2fb]">
              {contentOptions.title}
            </strong>
            <p className="mt-1 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
              {contentOptions.formats.length} option(s) trouvée(s). Plafond
              d’analyse :{" "}
              {Math.round(contentOptions.max_estimated_size_bytes / 1_000_000)}{" "}
              Mo
              {contentOptions.duration_seconds !== null &&
                ` · Durée : ${formatDuration(contentOptions.duration_seconds)}`}
              .
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-2.5">
        <ContentFormatSelect
          formats={contentOptions.formats}
          value={selectedFormatId}
          onValueChange={onSelectedFormatChange}
          disabled={isDownloading}
        />
        <Button
          type="button"
          size="lg"
          className="min-h-12 w-full justify-center gap-2 rounded-[10px] bg-[#2366f1] text-base font-semibold text-white hover:bg-[#1d56d4]"
          disabled={selectedFormatId === "" || isDownloading}
          onClick={onDownload}
        >
          {isDownloading ? (
            <LoaderCircle
              size={17}
              aria-hidden="true"
              className="animate-spin"
            />
          ) : (
            <Download size={17} aria-hidden="true" />
          )}
          {downloadPercent !== null
            ? `${downloadPercent}%`
            : isDownloading
              ? "Téléchargement…"
              : "Télécharger"}
        </Button>

        {isDownloading && (
          <div className="grid gap-1.5" role="status" aria-live="polite">
            <div
              className="h-2 overflow-hidden rounded-full bg-[#e8edf4] dark:bg-[#2b374a]"
              role="progressbar"
              aria-label={
                downloadProgress === null
                  ? "Préparation du fichier sur le serveur"
                  : "Progression du transfert vers le navigateur"
              }
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={downloadPercent ?? undefined}
            >
              <div
                className={`h-full rounded-full bg-[#2366f1] ${
                  downloadPercent !== null
                    ? ""
                    : "w-1/3 animate-[indeterminate-progress_1.4s_ease-in-out_infinite]"
                }`}
                style={
                  downloadPercent !== null
                    ? { width: `${downloadPercent}%` }
                    : undefined
                }
              />
            </div>
            <p className="text-sm text-[#52627a] dark:text-[#c5d0e0]">
              {downloadPercent !== null
                ? `${downloadPercent}% reçu par le navigateur`
                : downloadProgress
                  ? `${(downloadProgress.loaded / 1_000_000).toFixed(1)} Mo reçus`
                  : "Préparation du fichier sur le serveur…"}
            </p>
          </div>
        )}
      </div>

      <p className="mt-2 text-sm text-[#748197] dark:text-[#a0aec2]">
        Le fichier (100 Mo maximum) est reçu en mémoire avant son enregistrement.
        Un transfert interrompu ne peut pas reprendre; le serveur ne conserve
        pas le fichier.
      </p>
    </section>
  );
}
