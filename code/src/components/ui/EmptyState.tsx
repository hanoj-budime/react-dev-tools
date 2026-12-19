import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

interface Props {
  icon: LucideIcon;
  title: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, className, children }: Props) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-6 py-10 text-center",
        className,
      )}
    >
      <Icon className="h-7 w-7 text-subtle" aria-hidden="true" />
      <p className="text-sm font-medium text-content">{title}</p>
      {description ? <p className="max-w-sm text-xs text-muted">{description}</p> : null}
      {children}
    </div>
  );
}
