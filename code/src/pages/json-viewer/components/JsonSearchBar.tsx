import { useEffect, useMemo, useRef, useState } from "react";
import { CaseSensitive, ChevronDown, ChevronUp, Regex, Search, X } from "lucide-react";
import { Button, Select } from "@/components/ui";
import { useDebouncedValue } from "@/lib/hooks";
import { typeOf } from "../utils/jsonUtils";
import { cn } from "@/lib/cn";

type Scope = "key" | "value" | "type";

interface MatchEntry {
  path: string;
  key?: string;
  preview: string;
  type: string;
}

interface Props {
  data: unknown;
  onSelectPath: (path: string) => void;
  disabled?: boolean;
}

const MAX_MATCHES = 2000;

function preview(value: unknown): string {
  const type = typeOf(value);
  if (type === "array") return `Array(${(value as unknown[]).length})`;
  if (type === "object") return `Object(${Object.keys(value as object).length})`;
  return String(value);
}

export function JsonSearchBar({ data, onSelectPath, disabled }: Props) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("key");
  const [useRegex, setUseRegex] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [matches, setMatches] = useState<MatchEntry[]>([]);
  const [index, setIndex] = useState(-1);
  const [regexError, setRegexError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const debouncedQuery = useDebouncedValue(query, 220);

  const matcher = useMemo(() => {
    if (!debouncedQuery) return null;
    if (useRegex) {
      try {
        const re = new RegExp(debouncedQuery, caseSensitive ? "" : "i");
        return (candidate: string) => re.test(candidate);
      } catch (e) {
        return { error: e instanceof Error ? e.message : "Invalid regular expression" } as const;
      }
    }
    const needle = caseSensitive ? debouncedQuery : debouncedQuery.toLowerCase();
    return (candidate: string) => (caseSensitive ? candidate : candidate.toLowerCase()).includes(needle);
  }, [debouncedQuery, useRegex, caseSensitive]);

  useEffect(() => {
    if (!debouncedQuery || matcher === null) {
      setMatches([]);
      setIndex(-1);
      setRegexError(null);
      onSelectPath("");
      return;
    }

    if (typeof matcher !== "function") {
      setRegexError(matcher.error);
      setMatches([]);
      setIndex(-1);
      return;
    }

    setRegexError(null);
    const collected: MatchEntry[] = [];

    const walk = (node: unknown, path: string) => {
      if (collected.length >= MAX_MATCHES) return;
      if (Array.isArray(node)) {
        node.forEach((child, i) => {
          const childPath = `${path}[${i}]`;
          check(undefined, child, childPath);
          walk(child, childPath);
        });
      } else if (node && typeof node === "object") {
        Object.entries(node as Record<string, unknown>).forEach(([k, child]) => {
          const childPath = path === "$" ? `$.${k}` : `${path}.${k}`;
          check(k, child, childPath);
          walk(child, childPath);
        });
      }
    };

    const check = (key: string | undefined, value: unknown, path: string) => {
      if (collected.length >= MAX_MATCHES) return;
      const type = typeOf(value);
      const candidate = scope === "key" ? key ?? "" : scope === "value" ? preview(value) : type;
      if (scope === "key" && key === undefined) return;
      // The type scope is an exact match, otherwise "n" would hit number and null.
      const hit =
        scope === "type" && !useRegex
          ? caseSensitive
            ? candidate === debouncedQuery
            : candidate.toLowerCase() === debouncedQuery.toLowerCase()
          : matcher(candidate);
      if (hit) {
        collected.push({ path, key, preview: preview(value), type });
      }
    };

    walk(data, "$");
    setMatches(collected);
    setIndex(collected.length ? 0 : -1);
    if (collected.length) onSelectPath(collected[0].path);
    else onSelectPath("");
    // onSelectPath is stable via useCallback in the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, matcher, scope, debouncedQuery]);

  function step(delta: number) {
    if (!matches.length) return;
    const next = (index + delta + matches.length) % matches.length;
    setIndex(next);
    onSelectPath(matches[next].path);
  }

  function clear() {
    setQuery("");
    setMatches([]);
    setIndex(-1);
    onSelectPath("");
    inputRef.current?.focus();
  }

  const current = index >= 0 ? matches[index] : null;

  return (
    <div className="flex flex-col gap-1.5">
      <fieldset
        disabled={disabled}
        className={cn(
          "flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-1.5",
          disabled && "opacity-50",
        )}
      >
        <Search className="h-4 w-4 shrink-0 text-subtle" aria-hidden="true" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              step(e.shiftKey ? -1 : 1);
            } else if (e.key === "Escape") {
              clear();
            }
          }}
          placeholder="Search keys, values or types..."
          aria-label="Search the JSON tree"
          className="h-7 min-w-[8rem] flex-1 bg-transparent text-sm text-content outline-none placeholder:text-subtle"
        />

        {query ? (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="rounded p-1 text-subtle hover:text-content"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}

        <Select
          value={scope}
          onChange={(e) => setScope(e.target.value as Scope)}
          aria-label="Search scope"
          className="h-7 w-[6.5rem] py-0 text-xs"
        >
          <option value="key">Keys</option>
          <option value="value">Values</option>
          <option value="type">Types</option>
        </Select>

        <button
          type="button"
          onClick={() => setUseRegex((v) => !v)}
          aria-pressed={useRegex}
          title="Treat the search as a regular expression"
          className={cn(
            "grid h-7 w-7 place-items-center rounded-lg border border-line transition-colors",
            useRegex ? "bg-brand text-brand-fg" : "bg-surface text-muted hover:text-content",
          )}
        >
          <Regex className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setCaseSensitive((v) => !v)}
          aria-pressed={caseSensitive}
          title="Match case"
          className={cn(
            "grid h-7 w-7 place-items-center rounded-lg border border-line transition-colors",
            caseSensitive ? "bg-brand text-brand-fg" : "bg-surface text-muted hover:text-content",
          )}
        >
          <CaseSensitive className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-0.5">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => step(-1)} aria-label="Previous match">
            <ChevronUp className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => step(1)} aria-label="Next match">
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>

        <span className="shrink-0 text-xs tabular-nums text-muted">
          {matches.length ? `${index + 1} / ${matches.length}` : query ? "0 / 0" : ""}
        </span>
      </fieldset>

      {regexError ? (
        <p role="alert" className="text-xs text-danger">
          {regexError}
        </p>
      ) : current ? (
        <p className="code-font truncate text-xs text-subtle" title={current.path}>
          {current.path} <span className="text-muted">= {current.preview}</span>
        </p>
      ) : null}
    </div>
  );
}
