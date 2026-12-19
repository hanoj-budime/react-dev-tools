import { memo, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, Copy } from "lucide-react";
import { useTreeContext } from "../context/TreeContext";
import { typeOf } from "../utils/jsonUtils";
import { useCopyToClipboard } from "@/lib/hooks";
import { cn } from "@/lib/cn";

/**
 * Bracket depth colours. Full class strings are written out so Tailwind can
 * see them - never build these names dynamically.
 */
const DEPTH_STYLES = [
  { text: "text-rose-500 dark:text-rose-400", border: "border-rose-500/35 dark:border-rose-400/30" },
  { text: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-500/35 dark:border-emerald-400/30" },
  { text: "text-sky-600 dark:text-sky-400", border: "border-sky-500/35 dark:border-sky-400/30" },
  { text: "text-amber-600 dark:text-amber-400", border: "border-amber-500/35 dark:border-amber-400/30" },
  { text: "text-fuchsia-600 dark:text-fuchsia-400", border: "border-fuchsia-500/35 dark:border-fuchsia-400/30" },
  { text: "text-cyan-600 dark:text-cyan-400", border: "border-cyan-500/35 dark:border-cyan-400/30" },
  { text: "text-violet-600 dark:text-violet-400", border: "border-violet-500/35 dark:border-violet-400/30" },
];

const depthStyle = (depth: number) => DEPTH_STYLES[depth % DEPTH_STYLES.length];

const VALUE_CLASS: Record<string, string> = {
  string: "text-emerald-600 dark:text-emerald-400",
  number: "text-violet-600 dark:text-violet-400",
  boolean: "text-amber-600 dark:text-amber-400",
  null: "text-subtle italic",
  undefined: "text-subtle italic",
};

function renderValue(value: unknown) {
  const type = typeOf(value);
  if (type === "array") return <span className="text-muted">Array[{(value as unknown[]).length}]</span>;
  if (type === "object")
    return <span className="text-muted">Object&#123;{Object.keys(value as object).length}&#125;</span>;
  if (type === "string") return <span className={VALUE_CLASS.string}>&quot;{String(value)}&quot;</span>;
  return <span className={VALUE_CLASS[type] ?? "text-content"}>{String(value)}</span>;
}

interface Props {
  keyName: string;
  value: unknown;
  path: string;
  depth: number;
  selectedPath?: string | null;
  isLast?: boolean;
}

function TreeNodeBase({ keyName, value, path, depth, selectedPath }: Props) {
  const { action, nonce } = useTreeContext();
  const branch = value !== null && typeof value === "object";

  // A node that mounts after "expand all" starts open, so the intent cascades
  // into subtrees that did not exist when the button was pressed.
  const initialOpen = action === "expand" ? true : action === "collapse" ? false : depth < 1;
  const [open, setOpen] = useState(initialOpen);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const { copied, copy } = useCopyToClipboard(1200);

  // React only when the nonce actually changes, so a stale intent never
  // overrides a branch the user toggled by hand.
  const seenNonce = useRef(nonce);
  useEffect(() => {
    if (seenNonce.current === nonce) return;
    seenNonce.current = nonce;
    if (branch) setOpen(action === "expand");
  }, [branch, nonce, action]);

  // Children mount on first open and stay mounted, so collapsing a parent keeps
  // the expanded state of everything underneath it.
  const [hasOpened, setHasOpened] = useState(initialOpen);
  useEffect(() => {
    if (open) setHasOpened(true);
  }, [open]);

  // Reveal and scroll to the node the search bar selected.
  useEffect(() => {
    if (!selectedPath) return;
    if (selectedPath === path) {
      setOpen(true);
      nodeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (selectedPath.startsWith(`${path}.`) || selectedPath.startsWith(`${path}[`)) {
      setOpen(true);
    }
  }, [selectedPath, path]);

  const isSelected = selectedPath === path;
  const isArray = Array.isArray(value);
  const style = depthStyle(depth);
  const type = typeOf(value);

  const entries: [string, unknown][] = branch
    ? isArray
      ? (value as unknown[]).map((v, i) => [String(i), v])
      : Object.entries(value as Record<string, unknown>)
    : [];

  function copyValue() {
    void copy(typeof value === "object" ? JSON.stringify(value, null, 2) : String(value));
  }

  return (
    <div ref={nodeRef} className="pl-1">
      <div
        className={cn(
          "group flex items-center gap-1.5 rounded-lg px-1 py-[3px] transition-colors",
          isSelected ? "bg-warn/20 ring-1 ring-warn/40" : "hover:bg-surface-2",
        )}
      >
        <span className="grid h-4 w-4 shrink-0 place-items-center">
          {branch ? (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? `Collapse ${keyName}` : `Expand ${keyName}`}
              aria-expanded={open}
              className="grid h-4 w-4 place-items-center rounded text-subtle transition-colors hover:text-content"
            >
              {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          ) : (
            <span className="h-1 w-1 rounded-full bg-line" aria-hidden="true" />
          )}
        </span>

        <span className="code-font flex min-w-0 flex-1 items-center gap-1.5 text-[13px] leading-5">
          <span className="shrink-0 text-sky-700 dark:text-sky-300">{keyName}</span>
          <span className="text-subtle">:</span>
          {branch ? (
            <span className={cn("shrink-0", style.text)}>
              {open ? (isArray ? "[" : "{") : isArray ? "[ ... ]" : "{ ... }"}
            </span>
          ) : (
            <span className="truncate">{renderValue(value)}</span>
          )}
          <span className="shrink-0 rounded border border-line bg-surface-2 px-1.5 text-[10px] text-subtle">
            {type}
          </span>
        </span>

        <button
          type="button"
          onClick={copyValue}
          title={copied ? "Copied" : "Copy this value"}
          aria-label={`Copy value of ${keyName}`}
          className={cn(
            "shrink-0 rounded p-1 text-subtle opacity-0 transition-opacity hover:text-content focus-visible:opacity-100 group-hover:opacity-100",
            copied && "text-ok opacity-100",
          )}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>

      {branch && hasOpened ? (
        <div className={cn("ml-2 border-l pl-2", style.border, !open && "hidden")}>
          {entries.map(([k, v]) => (
            <TreeNode
              key={k}
              keyName={k}
              value={v}
              depth={depth + 1}
              path={isArray ? `${path}[${k}]` : `${path}.${k}`}
              selectedPath={selectedPath}
            />
          ))}
          <div className={cn("code-font pl-1 text-[13px]", style.text)}>{isArray ? "]" : "}"}</div>
        </div>
      ) : null}
    </div>
  );
}

const TreeNode = memo(TreeNodeBase);
export default TreeNode;
