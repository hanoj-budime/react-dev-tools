export interface ParseError {
  message: string;
  position: number | null;
  line: number | null;
  column: number | null;
}

export interface ParseResult {
  parsed: unknown;
  error: ParseError | null;
}

/** Quotes bare object keys, e.g. `{a: 1}` -> `{"a": 1}`. Used only as a fallback. */
export function convertToValidJSON(text: string): string {
  return text.replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":');
}

/**
 * Parses JSON that may be strict, lenient (unquoted keys) or stringified more
 * than once, e.g. `"{\"a\":1}"`.
 */
export function normalizeJSON(text: string): unknown {
  const attempt = (candidate: string): unknown => {
    let value: unknown = JSON.parse(candidate);
    // Unwrap repeatedly stringified payloads.
    let guard = 0;
    while (typeof value === "string" && guard < 10) {
      guard += 1;
      try {
        const next: unknown = JSON.parse(value);
        // Stop if parsing a plain string yields the same kind of scalar.
        if (typeof next === "string" && next === value) break;
        value = next;
      } catch {
        break;
      }
    }
    return value;
  };

  try {
    return attempt(text);
  } catch (strictError) {
    // Fall back to the lenient form so `{a: 1}` still works.
    try {
      return attempt(convertToValidJSON(text));
    } catch {
      throw strictError;
    }
  }
}

function locate(text: string, position: number | null) {
  if (position === null || position < 0) return { line: null, column: null };
  const upTo = text.slice(0, position);
  const lines = upTo.split("\n");
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

export function safeParse(text: string): ParseResult {
  if (text === null || text === undefined || text.trim() === "") {
    return { parsed: null, error: null };
  }

  try {
    return { parsed: normalizeJSON(text), error: null };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Invalid JSON";
    // V8 used to report "at position N"; newer versions report "line N column M".
    const posMatch = /position (\d+)/.exec(message);
    const lineMatch = /line (\d+) column (\d+)/.exec(message);
    const position = posMatch ? Number.parseInt(posMatch[1], 10) : null;
    const located = locate(text, position);
    const line = lineMatch ? Number.parseInt(lineMatch[1], 10) : located.line;
    const column = lineMatch ? Number.parseInt(lineMatch[2], 10) : located.column;
    return { parsed: null, error: { message, position, line, column } };
  }
}

export const pretty = (value: unknown, spaces = 2) => JSON.stringify(value, null, spaces);
export const minify = (value: unknown) => JSON.stringify(value);

export function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

export interface JsonStats {
  nodes: number;
  depth: number;
  arrays: number;
  objects: number;
}

/** Walks the tree once to produce a small summary shown above the viewer. */
export function computeStats(value: unknown): JsonStats {
  let nodes = 0;
  let depth = 0;
  let arrays = 0;
  let objects = 0;

  const walk = (node: unknown, level: number) => {
    nodes += 1;
    if (level > depth) depth = level;
    if (Array.isArray(node)) {
      arrays += 1;
      node.forEach((child) => walk(child, level + 1));
    } else if (node && typeof node === "object") {
      objects += 1;
      Object.values(node as Record<string, unknown>).forEach((child) => walk(child, level + 1));
    }
  };

  walk(value, 1);
  return { nodes, depth, arrays, objects };
}

/** Reads the value at a `$.a.b[0]` style path. */
export function valueAtPath(root: unknown, path: string): unknown {
  if (!path || path === "$") return root;
  const tokens = path
    .replace(/^\$\.?/, "")
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);

  let current: unknown = root;
  for (const token of tokens) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[token];
  }
  return current;
}
