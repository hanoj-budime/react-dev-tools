import { cn } from "@/lib/cn";

type Tone = "neutral" | "brand" | "ok" | "warn" | "danger";

const TONES: Record<Tone, string> = {
  neutral: "border-line bg-surface-2 text-muted",
  brand: "border-brand/35 bg-brand/10 text-brand",
  ok: "border-ok/35 bg-ok/10 text-ok",
  warn: "border-warn/35 bg-warn/10 text-warn",
  danger: "border-danger/35 bg-danger/10 text-danger",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
