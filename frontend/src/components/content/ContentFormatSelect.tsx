import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import type { ContentFormatOption } from "@/types/app";

type ContentFormatSelectProps = {
  formats: ContentFormatOption[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
};

function getMediaType(format: ContentFormatOption): string {
  if (!format.has_video) {
    return "Audio seul";
  }
  return format.has_audio ? "Vidéo + audio" : "Vidéo seule";
}

function getEstimatedSize(format: ContentFormatOption): string | null {
  if (format.file_size_estimate_bytes === null) {
    return null;
  }
  return `~${Math.round(format.file_size_estimate_bytes / 1_000_000)} Mo`;
}

export function ContentFormatSelect({
  formats,
  value,
  onValueChange,
  disabled = false,
}: Readonly<ContentFormatSelectProps>) {
  return (
    <div className="grid gap-2">
      <label
        htmlFor="content-format"
        className="text-sm font-semibold text-[#27344a] dark:text-[#edf2fb]"
      >
        Format de téléchargement
      </label>
      <Select.Root<string>
        value={value || null}
        onValueChange={(nextValue) => onValueChange(nextValue ?? "")}
        disabled={disabled}
      >
        <Select.Trigger
          id="content-format"
          className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[10px] border border-[#dfe5ef] bg-white px-3.5 text-left text-base text-[#27344a] shadow-sm outline-none transition focus-visible:border-[#5685ef] focus-visible:ring-4 focus-visible:ring-[#5685ef]/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2b374a] dark:bg-[#111724] dark:text-[#edf2fb]"
        >
          <Select.Value placeholder="Choisir un format…" />
          <Select.Icon className="shrink-0 text-[#748197] dark:text-[#a0aec2]">
            <ChevronDown size={18} aria-hidden="true" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            sideOffset={6}
            alignItemWithTrigger={false}
            side="bottom"
            align="start"
            className="z-50 min-w-(--anchor-width)"
          >
            <Select.Popup className="max-h-80 overflow-hidden rounded-xl border border-[#e1e7f0] bg-white p-1.5 text-[#27344a] shadow-xl outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 dark:border-[#344158] dark:bg-[#171f2e] dark:text-[#edf2fb]">
              <Select.List className="max-h-76 overflow-y-auto">
                {formats.map((format) => {
                  const estimatedSize = getEstimatedSize(format);
                  return (
                    <Select.Item
                      key={format.format_id}
                      value={format.format_id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 outline-none transition-colors data-highlighted:bg-[#edf4ff] data-selected:bg-[#f3f7ff] dark:data-highlighted:bg-[#263650] dark:data-selected:bg-[#202e49]"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#2366f1]/10 text-sm font-bold text-[#2366f1] dark:text-[#8eb0ff]">
                        {format.resolution ?? "A"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Select.ItemText>
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-semibold">
                              {format.resolution ?? "Audio"}
                            </span>
                            <span className="rounded bg-[#f1f5fb] px-1.5 py-0.5 text-xs font-bold uppercase text-[#52627a] dark:bg-[#263247] dark:text-[#c5d0e0]">
                              {format.extension}
                            </span>
                          </span>
                        </Select.ItemText>
                        <span className="mt-0.5 block text-sm text-[#748197] dark:text-[#a0aec2]">
                          {getMediaType(format)}
                          {estimatedSize && ` · ${estimatedSize}`}
                        </span>
                      </div>
                      <Select.ItemIndicator className="text-[#2366f1] dark:text-[#8eb0ff]">
                        <Check size={17} aria-hidden="true" />
                      </Select.ItemIndicator>
                    </Select.Item>
                  );
                })}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
