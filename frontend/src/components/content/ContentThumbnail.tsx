import { ImageOff } from "lucide-react";
import { useState } from "react";

type ContentThumbnailProps = {
  src: string | null;
  title: string;
  compact?: boolean;
};

export function ContentThumbnail({
  src,
  title,
  compact = false,
}: Readonly<ContentThumbnailProps>) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const containerClass = compact
    ? "relative aspect-video w-20 shrink-0 overflow-hidden rounded-[8px] border border-[#e8edf4] bg-[#edf2f8] max-[650px]:w-16 dark:border-[#2b374a] dark:bg-[#202b3d]"
    : "relative aspect-video w-full shrink-0 overflow-hidden rounded-[10px] border border-[#e8edf4] bg-[#edf2f8] sm:max-w-52 dark:border-[#2b374a] dark:bg-[#202b3d]";

  return (
    <div className={containerClass}>
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt={`Miniature de ${title}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-[#8290a5] dark:text-[#a0aec2]">
          <ImageOff size={24} aria-hidden="true" />
          <span className="sr-only">Miniature indisponible</span>
        </span>
      )}
    </div>
  );
}
