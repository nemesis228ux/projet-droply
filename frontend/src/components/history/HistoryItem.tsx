import { Check, FileVideo2, RotateCcw, Trash2 } from "lucide-react";
import type { HistoryEntry } from "../../types/app";
import { ContentThumbnail } from "../content/ContentThumbnail";

type HistoryItemProps = {
  entry: HistoryEntry;
  onReuse?: (url: string) => void;
  onDelete?: (id: number) => void;
  deleteDisabled?: boolean;
};

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function HistoryItem({
  entry,
  onReuse,
  onDelete,
  deleteDisabled = false,
}: Readonly<HistoryItemProps>) {
  const contentUrl = entry.contentUrl;

  return (
    <article className="flex min-w-0 items-center gap-2.5 border-b border-[#e8edf4] py-3 last:border-0 dark:border-[#2b374a] max-[650px]:gap-2">
      {entry.thumbnailUrl ? (
        <ContentThumbnail
          src={entry.thumbnailUrl}
          title={entry.title}
          compact
        />
      ) : (
        <span className="grid aspect-video w-20 shrink-0 place-items-center rounded-[8px] border border-[#e8edf4] bg-[#edf2f8] text-[#3273e8] max-[650px]:w-16 dark:border-[#2b374a] dark:bg-[#202b3d] dark:text-[#8eb0ff]">
          <FileVideo2 size={19} aria-hidden="true" />
        </span>
      )}
      <div className="grid min-w-0 flex-1 gap-1">
        <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-base font-semibold text-[#192338] dark:text-[#edf2fb]">
          {entry.title}
        </strong>
        <span className="text-base text-[#748197] dark:text-[#a0aec2]">
          {entry.source}
        </span>
        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="whitespace-nowrap rounded border border-[#e8edf4] px-1.5 py-0.5 text-base text-[#748197] dark:border-[#2b374a] dark:text-[#a0aec2]">
            {entry.format}
          </span>
          <time
            className="text-base text-[#748197] dark:text-[#a0aec2]"
            dateTime={entry.completedAt}
          >
            {dateFormatter.format(new Date(entry.completedAt))}
          </time>
        </div>
        {contentUrl && onReuse && (
          <button
            type="button"
            className="mt-1 inline-flex min-h-9 w-fit items-center gap-1.5 rounded-md bg-[#2366f1]/10 px-2.5 text-base font-semibold text-[#2366f1] transition-colors hover:bg-[#2366f1]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2366f1] dark:text-[#8eb0ff]"
            onClick={() => onReuse(contentUrl)}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Réanalyser dans Droply
          </button>
        )}
      </div>
      <Check
        className="shrink-0 text-[#1c9a6d]"
        size={18}
        aria-label="Téléchargement terminé"
      />
      {onDelete ? (
        <button
          type="button"
          className="grid size-8 place-items-center rounded-md text-[#748197] transition-colors hover:bg-[#fff1f1] hover:text-[#bd3f3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2366f1] disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#a0aec2] dark:hover:bg-[#3a2529] dark:hover:text-[#ffb4b4]"
          aria-label={`Supprimer ${entry.title} de l’historique`}
          disabled={deleteDisabled}
          onClick={() => onDelete(entry.id)}
        >
          <Trash2 size={17} aria-hidden="true" />
        </button>
      ) : (
        <span aria-hidden="true" />
      )}
    </article>
  );
}
