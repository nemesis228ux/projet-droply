import { Check, FileVideo2, Trash2 } from "lucide-react";
import type { HistoryEntry } from "../../types/app";

type HistoryItemProps = {
  entry: HistoryEntry;
  onDelete?: (id: number) => void;
  deleteDisabled?: boolean;
};

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function HistoryItem({
  entry,
  onDelete,
  deleteDisabled = false,
}: Readonly<HistoryItemProps>) {
  return (
    <article className="grid min-h-16.25 grid-cols-[36px_minmax(0,1fr)_auto_minmax(95px,auto)_20px_32px] items-center gap-2.75 border-b border-[#e8edf4] last:border-0 dark:border-[#2b374a] max-[980px]:grid-cols-[36px_minmax(0,1fr)_auto_20px_32px] max-[650px]:min-h-15.5 max-[650px]:grid-cols-[33px_minmax(0,1fr)_20px_32px] max-[650px]:gap-2">
      <span
        className="grid size-8.5 place-items-center rounded-[9px] bg-[#ebf2ff] text-[#3273e8] max-[650px]:size-7.75 dark:bg-[#202e49] dark:text-[#8eb0ff]"
        aria-hidden="true"
      >
        <FileVideo2 size={19} />
      </span>
      <span className="grid min-w-0 gap-1">
        <strong className="overflow-hidden text-ellipsis whitespace-nowrap text-base font-semibold text-[#192338] dark:text-[#edf2fb]">
          {entry.title}
        </strong>
        <span className="text-base text-[#748197] dark:text-[#a0aec2]">
          {entry.source}
        </span>
      </span>
      <span className="whitespace-nowrap rounded border border-[#e8edf4] px-1.5 py-1 text-base text-[#748197] dark:border-[#2b374a] dark:text-[#a0aec2] max-[650px]:hidden">
        {entry.format}
      </span>
      <time
        className="whitespace-nowrap text-base text-[#748197] dark:text-[#a0aec2] max-[980px]:hidden"
        dateTime={entry.completedAt}
      >
        {dateFormatter.format(new Date(entry.completedAt))}
      </time>
      <Check
        className="text-[#1c9a6d] max-[650px]:w-4"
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
