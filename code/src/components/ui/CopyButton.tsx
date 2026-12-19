import { Check, Copy } from "lucide-react";
import { Button, type ButtonProps } from "./Button";
import { useCopyToClipboard } from "@/lib/hooks";
import { cn } from "@/lib/cn";

interface Props extends Omit<ButtonProps, "children" | "onClick"> {
  value: string;
  label?: string;
  /** Icon-only rendering. */
  compact?: boolean;
}

export function CopyButton({ value, label = "Copy", compact = false, className, ...rest }: Props) {
  const { copied, copy } = useCopyToClipboard();

  return (
    <Button
      {...rest}
      size={compact ? "icon" : rest.size ?? "sm"}
      onClick={() => void copy(value)}
      disabled={rest.disabled ?? !value}
      title={copied ? "Copied" : label}
      aria-label={compact ? label : undefined}
      className={cn(copied && "text-ok", className)}
    >
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {compact ? null : <span>{copied ? "Copied" : label}</span>}
    </Button>
  );
}
