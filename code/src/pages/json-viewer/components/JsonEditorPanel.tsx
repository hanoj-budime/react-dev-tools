import { useRef, useState } from "react";
import { AlignLeft, Braces, Download, Eraser, FileUp, Minimize2, Quote } from "lucide-react";
import { Button, Card, CardBody, CardHeader, CopyButton, TextArea } from "@/components/ui";
import { useToast } from "@/app/providers/ToastProvider";
import { byteLength, downloadText } from "@/lib/hooks";
import { minify, normalizeJSON, pretty, type ParseError } from "../utils/jsonUtils";
import { cn } from "@/lib/cn";

const SAMPLE = JSON.stringify(
  {
    service: "checkout",
    version: 3,
    enabled: true,
    retries: null,
    endpoints: [
      { name: "create", method: "POST", path: "/v1/orders", timeoutMs: 2500 },
      { name: "status", method: "GET", path: "/v1/orders/{id}", timeoutMs: 800 },
    ],
    owner: { team: "payments", contact: "payments@example.com" },
  },
  null,
  2,
);

interface Props {
  raw: string;
  onChange: (next: string) => void;
  error: ParseError | null;
}

export function JsonEditorPanel({ raw, onChange, error }: Props) {
  const { notify } = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  function transform(label: string, fn: (value: unknown) => string) {
    if (!raw.trim()) {
      notify("There is nothing to " + label.toLowerCase() + " yet.", "warning");
      return;
    }
    try {
      onChange(fn(normalizeJSON(raw)));
    } catch (e) {
      notify(e instanceof Error ? e.message : `${label} failed.`, "error");
    }
  }

  function readFile(file: File) {
    if (file.size > 8 * 1024 * 1024) {
      notify("That file is larger than 8 MB - the browser may struggle with it.", "warning");
    }
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result));
    reader.onerror = () => notify("The file could not be read.", "error");
    reader.readAsText(file);
  }

  return (
    <Card className="min-h-[26rem]">
      <CardHeader
        title="Source"
        subtitle={`${raw.length} chars - ${byteLength(raw)} bytes`}
        actions={
          <>
            <Button size="icon" variant="ghost" title="Pretty print" onClick={() => transform("Format", (v) => pretty(v, 2))}>
              <AlignLeft className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" title="Minify" onClick={() => transform("Minify", minify)}>
              <Minimize2 className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              title="Stringify (escape as a JSON string)"
              onClick={() => transform("Stringify", (v) => JSON.stringify(JSON.stringify(v)))}
            >
              <Quote className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" title="Load a .json file" onClick={() => fileRef.current?.click()}>
              <FileUp className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              title="Download"
              disabled={!raw}
              onClick={() => downloadText(`data-${Date.now()}.json`, raw, "application/json")}
            >
              <Download className="h-4 w-4" />
            </Button>
            <CopyButton value={raw} compact variant="ghost" />
            <Button size="icon" variant="ghost" title="Clear" disabled={!raw} onClick={() => onChange("")}>
              <Eraser className="h-4 w-4" />
            </Button>
          </>
        }
      />

      <CardBody
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) readFile(file);
        }}
      >
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json,.txt"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readFile(file);
            e.target.value = "";
          }}
        />

        <TextArea
          value={raw}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste JSON here, or drop a .json file onto this panel."
          aria-label="JSON source"
          aria-invalid={Boolean(error)}
          className={cn(
            "min-h-[20rem] flex-1 text-[13px]",
            dragging && "border-brand ring-2 ring-brand/35",
            error && "border-danger/60",
          )}
        />

        {error ? (
          <p role="alert" className="rounded-lg border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error.message}
            {error.line ? (
              <span className="ml-1 opacity-80">
                (line {error.line}, column {error.column})
              </span>
            ) : null}
          </p>
        ) : !raw ? (
          <button type="button" onClick={() => onChange(SAMPLE)} className="w-fit text-xs text-brand hover:underline">
            <Braces className="mr-1 inline h-3 w-3" />
            Load a sample document
          </button>
        ) : null}
      </CardBody>
    </Card>
  );
}
