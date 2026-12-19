import { useCallback, useMemo, useState } from "react";
import { Columns2, Rows2 } from "lucide-react";
import { PageHeader, SegmentedControl } from "@/components/ui";
import { useDebouncedValue, useLocalStorage } from "@/lib/hooks";
import { TOOLS } from "@/lib/tools";
import { JsonEditorPanel } from "./components/JsonEditorPanel";
import { JsonTreePanel } from "./components/JsonTreePanel";
import { JsonSearchBar } from "./components/JsonSearchBar";
import { safeParse } from "./utils/jsonUtils";

const TOOL = TOOLS.find((t) => t.id === "json-viewer")!;
type Layout = "split" | "stacked";

export function JsonViewerPage() {
  const [raw, setRaw] = useState("");
  const [highlightPath, setHighlightPath] = useState<string | null>(null);
  const [layout, setLayout] = useLocalStorage<Layout>("json.layout", "split");

  // Parsing is debounced so typing stays responsive on large documents.
  const debouncedRaw = useDebouncedValue(raw, 300);
  const { parsed, error } = useMemo(() => safeParse(debouncedRaw), [debouncedRaw]);

  const handleSelectPath = useCallback((path: string) => setHighlightPath(path || null), []);

  // A path from the previous document must not stay selected after a paste.
  const handleRawChange = useCallback((next: string) => {
    setRaw(next);
    setHighlightPath(null);
  }, []);

  const grid = layout === "split" ? "grid grid-cols-1 gap-4 lg:grid-cols-2" : "flex flex-col gap-4";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={TOOL.icon}
        accent={TOOL.accent}
        title={TOOL.name}
        description="Format, validate and explore JSON entirely in your browser."
        actions={
          <SegmentedControl<Layout>
            ariaLabel="Panel layout"
            size="sm"
            value={layout}
            onChange={setLayout}
            options={[
              { value: "split", label: <Columns2 className="h-4 w-4" />, title: "Side by side" },
              { value: "stacked", label: <Rows2 className="h-4 w-4" />, title: "Stacked" },
            ]}
          />
        }
      />

      <JsonSearchBar data={parsed} onSelectPath={handleSelectPath} disabled={parsed === null} />

      <div className={grid}>
        <JsonEditorPanel raw={raw} onChange={handleRawChange} error={error} />
        <JsonTreePanel data={parsed} error={error} highlightPath={highlightPath} hasInput={raw.trim().length > 0} />
      </div>
    </div>
  );
}
