import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, Home, Search } from "lucide-react";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/cn";

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Entry {
  id: string;
  name: string;
  tagline: string;
  path: string;
  icon: typeof Home;
  keywords: string[];
}

const ENTRIES: Entry[] = [
  { id: "home", name: "Home", tagline: "All tools", path: "/", icon: Home, keywords: ["home", "index", "all"] },
  ...TOOLS.map((t) => ({
    id: t.id,
    name: t.name,
    tagline: t.tagline,
    path: t.path,
    icon: t.icon,
    keywords: t.keywords,
  })),
];

export function CommandPalette({ open, onClose }: Props) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ENTRIES;
    return ENTRIES.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.tagline.toLowerCase().includes(q) ||
        e.keywords.some((k) => k.includes(q)),
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  if (!open) return null;

  function go(path: string) {
    navigate(path);
    onClose();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = results[active];
      if (target) go(target.path);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/45 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Jump to a tool"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
        className="w-full max-w-lg animate-scale-in overflow-hidden rounded-2xl border border-line bg-surface shadow-pop"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <Search className="h-4 w-4 shrink-0 text-subtle" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a tool..."
            aria-label="Search tools"
            className="h-12 flex-1 bg-transparent text-sm text-content outline-none placeholder:text-subtle"
          />
          <kbd className="hidden rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] text-subtle sm:block">
            Esc
          </kbd>
        </div>

        <ul className="max-h-72 scrollable p-1.5">
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted">No tool matches that search.</li>
          ) : (
            results.map((entry, index) => {
              const Icon = entry.icon;
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(entry.path)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      index === active ? "bg-surface-2" : "hover:bg-surface-2",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-content">{entry.name}</span>
                      <span className="block truncate text-xs text-muted">{entry.tagline}</span>
                    </span>
                    {index === active ? (
                      <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-subtle" aria-hidden="true" />
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
