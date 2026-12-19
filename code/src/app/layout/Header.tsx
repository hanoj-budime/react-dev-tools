import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, Search, X } from "lucide-react";
import { SITE, TOOLS } from "@/lib/tools";
import { Button } from "@/components/ui";
import { ThemeSwitcher, ThemeToggleButton } from "./ThemeToggle";
import { cn } from "@/lib/cn";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-medium transition-colors",
    isActive ? "bg-brand/10 text-brand" : "text-muted hover:bg-surface-2 hover:text-content",
  );

export function Header({ onOpenPalette }: { onOpenPalette: () => void }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 rounded-lg"
          onClick={() => setMobileOpen(false)}
        >
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt=""
            aria-hidden="true"
            className="h-8 w-8 rounded-lg"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-content">{SITE.name}</span>
        </Link>

        <nav aria-label="Tools" className="ml-2 hidden items-center gap-1 lg:flex">
          {TOOLS.map((tool) => (
            <NavLink key={tool.id} to={tool.path} className={navLinkClass}>
              <tool.icon className="h-4 w-4" aria-hidden="true" />
              {tool.navLabel}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPalette}
            className="hidden h-9 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 text-sm text-subtle transition-colors hover:text-content sm:flex"
            aria-label="Open the tool switcher"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">Jump to...</span>
            <kbd className="hidden rounded border border-line bg-surface px-1.5 py-0.5 font-sans text-[10px] md:inline">
              Ctrl K
            </kbd>
          </button>

          <ThemeSwitcher className="hidden sm:inline-flex" />
          <ThemeToggleButton className="sm:hidden" />

          <Button
            size="icon"
            variant="secondary"
            className="lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          aria-label="Tools"
          className="animate-fade-in border-t border-line bg-surface px-4 py-2 lg:hidden"
        >
          <ul className="mx-auto flex max-w-7xl flex-col gap-1">
            {TOOLS.map((tool) => (
              <li key={tool.id}>
                <NavLink
                  to={tool.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive ? "bg-brand/10 text-brand" : "text-muted hover:bg-surface-2 hover:text-content",
                    )
                  }
                >
                  <tool.icon className="h-4 w-4" aria-hidden="true" />
                  <span className="flex-1">{tool.name}</span>
                  <span className="text-xs text-subtle">{tool.tagline}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
