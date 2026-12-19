import { useCallback, useEffect, useRef, useState } from "react";

/** Namespaced storage keys so every tool reads/writes consistently. */
export const storageKey = (name: string) => `devtools:${name}`;

/** State mirrored into localStorage, safe when storage is unavailable. */
export function useLocalStorage<T>(key: string, initial: T, revive?: (stored: unknown) => T) {
  const fullKey = storageKey(key);

  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(fullKey);
      if (raw === null) return initial;
      const parsed: unknown = JSON.parse(raw);
      return revive ? revive(parsed) : (parsed as T);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(fullKey, JSON.stringify(value));
    } catch {
      /* quota or private mode - ignore */
    }
  }, [fullKey, value]);

  return [value, setValue] as const;
}

/** Debounced mirror of a value. */
export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

/** Copy helper that reports a short-lived "copied" flag. */
export function useCopyToClipboard(resetAfter = 1600) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(
    async (text: string) => {
      if (!text) return false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          // Fallback for non-secure contexts.
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setCopied(true);
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), resetAfter);
        return true;
      } catch {
        return false;
      }
    },
    [resetAfter],
  );

  return { copied, copy };
}

/** Registers a global hotkey, e.g. useHotkey("k", { meta: true }, fn). */
export function useHotkey(
  key: string,
  options: { meta?: boolean; ctrl?: boolean; shift?: boolean },
  handler: (e: KeyboardEvent) => void,
) {
  const saved = useRef(handler);
  saved.current = handler;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== key.toLowerCase()) return;
      const wantsMod = options.meta || options.ctrl;
      if (wantsMod && !(e.metaKey || e.ctrlKey)) return;
      if (!wantsMod && (e.metaKey || e.ctrlKey)) return;
      if (options.shift && !e.shiftKey) return;
      saved.current(e);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [key, options.meta, options.ctrl, options.shift]);
}

/** Triggers a browser download for a text payload. */
export function downloadText(filename: string, text: string, mime = "text/plain") {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Firefox cancels the download if the blob URL is revoked synchronously.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Byte length of a string as UTF-8. */
export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}
