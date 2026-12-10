import { ArrowRight, Link2, LoaderCircle } from "lucide-react";
import type { SubmitEvent } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type UrlEntryFormProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  submitLabel: string;
  isSubmitting?: boolean;
  disabled?: boolean;
  id?: string;
};

export function UrlEntryForm({
  value,
  onChange,
  onSubmit,
  submitLabel,
  isSubmitting = false,
  disabled = false,
  id = "source-url",
}: Readonly<UrlEntryFormProps>) {
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form className="grid gap-2.5" onSubmit={handleSubmit}>
      <label
        className="text-base font-semibold text-[#27344a] dark:text-[#edf2fb]"
        htmlFor={id}
      >
        Lien du contenu
      </label>
      <div className="flex min-h-12.5 items-center gap-2.5 rounded-[10px] border border-[#dfe5ef] bg-white px-3.25 text-[#8290a5] transition focus-within:border-[#5685ef] focus-within:ring-4 focus-within:ring-[#5685ef]/10 dark:border-[#2b374a] dark:bg-[#111724]">
        <Link2 size={19} aria-hidden="true" className="shrink-0" />
        <Input
          id={id}
          type="url"
          placeholder="https://exemple.com/video"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          disabled={disabled}
          className="h-11.5 min-w-0 border-0 bg-transparent p-0 text-base shadow-none focus-visible:ring-0 dark:text-[#edf2fb] max-[560px]:h-10.5 max-[560px]:text-base"
        />
      </div>
      <Button
        className="min-h-12 justify-center gap-2 rounded-[10px] bg-[#2366f1] text-base font-semibold text-white hover:bg-[#1d56d4] max-[560px]:min-h-11.25 max-[560px]:text-base"
        size="lg"
        type="submit"
        disabled={disabled}
      >
        {isSubmitting ? (
          <LoaderCircle
            size={17}
            aria-hidden="true"
            className="animate-spin"
          />
        ) : (
          <ArrowRight size={17} aria-hidden="true" />
        )}
        {submitLabel}
      </Button>
    </form>
  );
}
