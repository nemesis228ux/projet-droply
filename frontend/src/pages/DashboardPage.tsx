import { ArrowRight, Clock3, Download, Info } from "lucide-react";
import { useState } from "react";
import { HistoryItem } from "../components/history/HistoryItem";
import { UrlEntryForm } from "../components/UrlEntryForm";
import { Button } from "../components/ui/button";
import { mockHistory } from "../data/mockHistory";
import {
  downloadContent,
  getContentOptions,
} from "../lib/contentLinks";
import type { ContentOptions } from "@/types/app";

type DashboardPageProps = {
  url: string;
  onUrlChange: (value: string) => void;
};

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export function DashboardPage({
  url,
  onUrlChange,
}: Readonly<DashboardPageProps>) {
  const [contentOptions, setContentOptions] = useState<ContentOptions | null>(
    null,
  );
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);

  const analyzeContent = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setDownloadError(null);
    setContentOptions(null);
    try {
      setContentOptions(await getContentOptions(url));
    } catch (error) {
      setAnalysisError(
        error instanceof Error
          ? error.message
          : "L’analyse de cette vidéo a échoué.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const downloadFormat = async (formatId: string) => {
    setDownloadingFormat(formatId);
    setDownloadError(null);
    try {
      await downloadContent(url, formatId);
    } catch (error) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : "Le téléchargement de cette vidéo a échoué.",
      );
    } finally {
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
              setAnalysisError(null);
              setDownloadError(null);
            }}
            onSubmit={analyzeContent}
            submitLabel={isAnalyzing ? "Analyse en cours…" : "Voir les options"}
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
        <output className="mt-3.5 flex items-center gap-2.75 rounded-[10px] border border-[#ccebdc] bg-[#f5fcf8] p-3.25 dark:border-[#24523f] dark:bg-[#1c302a]">
          <span className="grid size-7.5 shrink-0 place-items-center rounded-[9px] bg-[#dff5e9] text-[#16835d]">
            <ArrowRight size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <strong className="text-base text-[#192338] dark:text-[#edf2fb]">
              {contentOptions.title}
            </strong>
            <p className="mt-1 text-base leading-relaxed text-[#748197] dark:text-[#a0aec2]">
              {contentOptions.formats.length} option(s) trouvée(s). Plafond
              d’analyse :{" "}
              {Math.round(
                contentOptions.max_estimated_size_bytes / 1_000_000,
              )}{" "}
              Mo
              {contentOptions.duration_seconds !== null &&
                ` · Durée : ${formatDuration(contentOptions.duration_seconds)}`}
              .
            </p>
            <ul className="mt-2 grid gap-1.5">
              {contentOptions.formats.map((format) => (
                <li
                  className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-lg border border-[#e8edf4] bg-white/70 px-3 py-2 text-base text-[#27344a] dark:border-[#2b374a] dark:bg-[#171f2e]/70 dark:text-[#edf2fb]"
                  key={format.format_id}
                >
                  <span className="min-w-12 font-semibold">
                    {format.resolution ?? "Audio"}
                  </span>
                  <span className="rounded bg-[#f1f5fb] px-1.5 py-0.5 text-sm font-semibold uppercase text-[#52627a] dark:bg-[#263247] dark:text-[#c5d0e0]">
                    {format.extension}
                  </span>
                  <span className="text-[#748197] dark:text-[#a0aec2]">
                    {format.has_video && format.has_audio
                      ? "Vidéo + audio"
                      : format.has_video
                        ? "Vidéo seule"
                        : "Audio seul"}
                  </span>
                  {format.file_size_estimate_bytes && (
                    <span className="text-[#748197] dark:text-[#a0aec2]">
                      ~
                      {Math.round(
                        format.file_size_estimate_bytes / 1_000_000,
                      )}{" "}
                      Mo
                    </span>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="ml-auto gap-1.5"
                    disabled={downloadingFormat !== null}
                    onClick={() => void downloadFormat(format.format_id)}
                    aria-label={`Télécharger ${format.resolution ?? "l’audio"} en ${format.extension}`}
                  >
                    <Download size={14} aria-hidden="true" />
                    {downloadingFormat === format.format_id
                      ? "Téléchargement…"
                      : "Télécharger"}
                  </Button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-[#748197] dark:text-[#a0aec2]">
              Le fichier (100 Mo maximum) est reçu en mémoire avant son
              enregistrement. Un transfert interrompu ne peut pas reprendre;
              le serveur ne conserve pas le fichier.
            </p>
          </div>
        </output>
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
            <span className="text-base font-extrabold tracking-[1.15px] text-[#4774c9] dark:text-[#8eb0ff]">
              POUR REPRENDRE
            </span>
            <h2 className="mt-1 text-base font-bold text-[#192338] dark:text-[#edf2fb]">
              Activité récente
            </h2>
          </div>
          <span className="rounded-full bg-[#f7f9fc] px-2 py-1 text-base font-semibold text-[#748197] dark:bg-[#171f2e] dark:text-[#a0aec2]">
            Exemples
          </span>
        </div>
        <div className="overflow-hidden rounded-[13px] border border-[#e8edf4] bg-white px-2.75 shadow-[0_3px_12px_#20345a08] dark:border-[#2b374a] dark:bg-[#171f2e] min-[651px]:px-4.25">
          {mockHistory.slice(0, 2).map((entry) => (
            <HistoryItem entry={entry} key={entry.id} />
          ))}
        </div>
      </section>
    </div>
  );
}
