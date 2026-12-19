import { useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, ClipboardPaste, Columns2, Download, Eraser, Rows2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CopyButton,
  Field,
  PageHeader,
  SegmentedControl,
  Select,
  TextArea,
} from "@/components/ui";
import { byteLength, downloadText, useDebouncedValue, useLocalStorage } from "@/lib/hooks";
import { useToast } from "@/app/providers/ToastProvider";
import { TOOLS } from "@/lib/tools";
import { CODECS, codecById, runCodec } from "./utils/codecs";
import { cn } from "@/lib/cn";

const TOOL = TOOLS.find((t) => t.id === "encoder-decoder")!;
type Mode = "encode" | "decode";
type Layout = "split" | "stacked";

const SAMPLE = "https://example.com/search?q=hello world&lang=en";

export function EncoderDecoderPage() {
  const { notify } = useToast();
  const [input, setInput] = useState("");
  const [format, setFormat] = useLocalStorage<string>("encoder.format", "url");
  const [mode, setMode] = useLocalStorage<Mode>("encoder.mode", "encode");
  const [layout, setLayout] = useLocalStorage<Layout>("encoder.layout", "split");

  const codec = codecById(format);
  const debouncedInput = useDebouncedValue(input, 150);

  // Some codecs only work one way - flip the mode rather than showing an error.
  const oneWay = Boolean(codec.decodeOnly || codec.encodeOnly);

  useEffect(() => {
    if (codec.decodeOnly && mode !== "decode") setMode("decode");
    else if (codec.encodeOnly && mode !== "encode") setMode("encode");
  }, [codec.decodeOnly, codec.encodeOnly, mode, setMode]);

  const effectiveMode: Mode = codec.decodeOnly ? "decode" : codec.encodeOnly ? "encode" : mode;

  const result = useMemo(
    () => runCodec(codec, effectiveMode, debouncedInput),
    [codec, effectiveMode, debouncedInput],
  );

  function handleSwap() {
    if (oneWay) {
      notify(`${codec.label.replace(/ \(.*\)$/, "")} only works in one direction.`, "warning");
      return;
    }
    // Recompute synchronously: `result` lags the input by the debounce window.
    const current = runCodec(codec, effectiveMode, input);
    if (!current.value) {
      setMode((m) => (m === "encode" ? "decode" : "encode"));
      return;
    }
    setInput(current.value);
    setMode((m) => (m === "encode" ? "decode" : "encode"));
  }

  function handleClear() {
    setInput("");
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        notify("The clipboard is empty.", "warning");
        return;
      }
      setInput(text);
    } catch {
      notify("The browser blocked clipboard access. Paste with Ctrl V instead.", "error");
    }
  }

  function handleDownload() {
    if (!result.value) return;
    downloadText(`${codec.id}-${effectiveMode}d.txt`, result.value);
  }

  const panelClass = layout === "split" ? "grid grid-cols-1 gap-4 lg:grid-cols-2" : "flex flex-col gap-4";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={TOOL.icon}
        accent={TOOL.accent}
        title={TOOL.name}
        description="Converts as you type. Nothing is sent anywhere."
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

      <Card>
        <CardBody className="gap-4 sm:flex-row sm:items-end">
          <Field label="Format" className="sm:max-w-xs sm:flex-1" hint={codec.hint}>
            {(props) => (
              <Select {...props} value={format} onChange={(e) => setFormat(e.target.value)}>
                {CODECS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <div className="flex flex-wrap items-center gap-2 sm:pb-[1.375rem]">
            <SegmentedControl<Mode>
              ariaLabel="Direction"
              value={effectiveMode}
              onChange={setMode}
              options={[
                { value: "encode", label: "Encode" },
                { value: "decode", label: "Decode" },
              ]}
              disabled={oneWay}
            />
            <Button size="sm" onClick={handleSwap} title="Send the result back to the input and flip direction">
              <ArrowRightLeft className="h-4 w-4" />
              Swap
            </Button>
          </div>
        </CardBody>
      </Card>

      <div className={panelClass}>
        <Card className="min-h-[26rem]">
          <CardHeader
            title="Input"
            subtitle={`${input.length} chars - ${byteLength(input)} bytes`}
            actions={
              <>
                <Button size="icon" variant="ghost" onClick={handlePaste} title="Paste from clipboard">
                  <ClipboardPaste className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={handleClear} title="Clear input" disabled={!input}>
                  <Eraser className="h-4 w-4" />
                </Button>
              </>
            }
          />
          <CardBody>
            <TextArea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                codec.decodeOnly
                  ? "Paste a JWT (header.payload.signature)..."
                  : "Type or paste text here - the result updates as you type."
              }
              aria-label="Text to convert"
              className="min-h-[16rem] flex-1"
            />
            {!input ? (
              <button
                type="button"
                onClick={() => setInput(codec.decodeOnly ? "" : SAMPLE)}
                disabled={codec.decodeOnly}
                className="w-fit text-xs text-brand transition-opacity hover:underline disabled:opacity-0"
              >
                Load a sample
              </button>
            ) : null}
          </CardBody>
        </Card>

        <Card className="min-h-[26rem]">
          <CardHeader
            title="Result"
            subtitle={
              result.error
                ? "Could not convert"
                : `${result.value.length} chars - ${byteLength(result.value)} bytes`
            }
            actions={
              <>
                <Badge tone={result.error ? "danger" : "neutral"}>
                  {effectiveMode === "encode" ? "Encoded" : "Decoded"}
                </Badge>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={handleDownload}
                  disabled={!result.value}
                  title="Download result"
                >
                  <Download className="h-4 w-4" />
                </Button>
                <CopyButton value={result.value} compact variant="ghost" />
              </>
            }
          />
          <CardBody>
            <TextArea
              readOnly
              value={result.error ? "" : result.value}
              placeholder="The converted text appears here."
              aria-label="Conversion result"
              className="min-h-[16rem] flex-1 bg-surface-2/70"
            />
            {result.error ? (
              <p role="alert" className="rounded-lg border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger">
                {result.error}
              </p>
            ) : null}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
