import { forwardRef } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "subtle" | "danger";
type Size = "sm" | "md" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-brand text-brand-fg shadow-sm hover:brightness-110 active:brightness-95 disabled:hover:brightness-100",
  secondary:
    "border border-line bg-surface-2 text-content hover:bg-surface-3 active:bg-surface-3",
  ghost: "text-muted hover:bg-surface-2 hover:text-content",
  subtle: "bg-brand-soft text-brand hover:brightness-105",
  danger: "bg-danger text-white hover:brightness-110",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3 text-xs",
  md: "h-10 gap-2 px-4 text-sm",
  icon: "h-9 w-9 justify-center",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", size = "md", type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      // An icon-only button has no text, so fall back to its title for a name.
      aria-label={props["aria-label"] ?? (size === "icon" ? props.title : undefined)}
      className={cn(
        "inline-flex select-none items-center rounded-xl font-medium transition-all duration-150",
        "disabled:cursor-not-allowed disabled:opacity-45",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
});
