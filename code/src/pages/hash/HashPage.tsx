import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Eraser, FileUp, ShieldAlert, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  CopyButton,
  Field,
  Input,
  PageHeader,
  SegmentedControl,
  Select,
  TextArea,
} from "@/components/ui";
import { useDebouncedValue, useLocalStorage } from "@/lib/hooks";
import { useToast } from "@/app/providers/ToastProvider";
import { TOOLS } from "@/lib/tools";
import {
  ALGORITHM_KINDS,
  algorithmById,
  algorithmsOfKind,
  cryptoAvailable,
  defaultParams,
  digestsMatch,
  formatBytes,
  presentDigest,
  runAlgorithm,
  type AlgorithmKind,
  type DigestFormat,
  type ParamSpec,
  type ParamValues,
} from "./utils/hash";
import { cn } from "@/lib/cn";

const TOOL = TOOLS.find((t) => t.id === "hash")!;
type Source = "text" | "file";

/** Ready-made inputs, offered per algorithm type. */
const SAMPLES: Record<AlgorithmKind, { label: string; text: string }[]> = {
  checksum: [
    { label: "abc", text: "abc" },
    { label: "Pangram", text: "The quick brown fox jumps over the lazy dog" },
    { label: "JSON payload", text: '{"event":"order.created","id":"ord_1024","total":49.99}' },
  ],
  hmac: [
    { label: "RFC test vector", text: "what do ya want for nothing?" },
    { label: "Pangram", text: "The quick brown fox jumps over the lazy dog" },
    { label: "Webhook body", text: '{"id":"evt_8812","type":"payment.succeeded"}' },
  ],
};

const SECRET_KEY_SAMPLES = [
  { label: "RFC test key", value: "Jefe" },
  { label: "Webhook secret", value: "demo-webhook-secret" },
];

const SAMPLE_BUTTON_CLASS =
  "rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-brand hover:text-content";

export function HashPage() {
  const { notify } = useToast();

  const [storedKind, setKind] = useLocalStorage<AlgorithmKind>("hash.kind", "checksum");
  const kind = ALGORITHM_KINDS.find((option) => option.id === storedKind)?.id ?? "checksum";
  const [algorithmId, setAlgorithmId] = useLocalStorage<string>("hash.algorithm", "SHA-256");
  const [format, setFormat] = useLocalStorage<DigestFormat>("hash.format", "hex");
  const [source, setSource] = useState<Source>("text");

  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [expected, setExpected] = useState("");

  const [digest, setDigest] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const runId = useRef(0);

  useEffect(() => {
    if (kind !== storedKind) setKind(kind);
  }, [kind, setKind, storedKind]);

  // Keep the algorithm inside the selected type.
  const options = useMemo(() => algorithmsOfKind(kind), [kind]);
  const spec = useMemo(() => {
    const found = options.find((a) => a.id === algorithmId);
    return found ?? options[0];
  }, [options, algorithmId]);

  const [params, setParams] = useState<ParamValues>(() => defaultParams(spec));

  // Every algorithm brings its own parameters, so reset them on a change.
  useEffect(() => {
    setParams(defaultParams(spec));
    if (spec.id !== algorithmId) setAlgorithmId(spec.id);
  }, [spec, algorithmId, setAlgorithmId]);

  const debouncedText = useDebouncedValue(text, 200);
  const debouncedParams = useDebouncedValue(params, 450);

  const supported = cryptoAvailable();
  const canUseFile = Boolean(spec.file);

  useEffect(() => {
    if (!canUseFile && source === "file") setSource("text");
  }, [canUseFile, source]);

  const compute = useCallback(async () => {
    const id = ++runId.current;
    setError(null);

    if (!supported) {
      setDigest("");
      setError("This browser does not expose Web Crypto on this page.");
      return;
    }

    const usingFile = source === "file" && canUseFile;
    if (!usingFile && !debouncedText) {
      setDigest("");
      return;
    }
    if (usingFile && !file) {
      setDigest("");
      return;
    }

    try {
      setBusy(true);
      const data = usingFile
        ? new Uint8Array(await file!.arrayBuffer())
        : new TextEncoder().encode(debouncedText);

      const result = await runAlgorithm({ spec, data, params: debouncedParams });

      // A newer run started while this one was awaiting - drop the stale result.
      if (id !== runId.current) return;
      setDigest(presentDigest(result, format));
    } catch (e) {
      if (id !== runId.current) return;
      setDigest("");
      setError(e instanceof Error ? e.message : "Hashing failed.");
    } finally {
      if (id === runId.current) setBusy(false);
    }
  }, [canUseFile, debouncedParams, debouncedText, file, format, source, spec, supported]);

  useEffect(() => {
    void compute();
  }, [compute]);

  function setParam(id: string, value: string) {
    setParams((p) => ({ ...p, [id]: value }));
  }

  function pickFile(next: File | null) {
    if (!next) return;
    if (next.size > 256 * 1024 * 1024) {
      notify("That file is over 256 MB - the browser has to hold it in memory.", "warning");
    }
    setFile(next);
    setSource("file");
  }

  const comparing = expected.trim().length > 0;
  const matches = comparing && digestsMatch(digest, expected);
  const samples = SAMPLES[kind];

  function renderParam(param: ParamSpec) {
    const value = params[param.id] ?? "";

    return (
      <Field key={param.id} label={param.label} hint={param.hint}>
        {(props) => (
          <>
            <Input
              {...props}
              className="code-font"
              type="password"
              autoComplete="off"
              value={value}
              onChange={(e) => setParam(param.id, e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-subtle">Samples:</span>
              {SECRET_KEY_SAMPLES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setParam(param.id, sample.value)}
                  className={SAMPLE_BUTTON_CLASS}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </>
        )}
      </Field>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={TOOL.icon}
        accent={TOOL.accent}
        title={TOOL.name}
        description="Checksums and keyed signatures, computed in your browser."
      />

      {!supported ? (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-danger/35 bg-danger/10 px-4 py-3 text-sm text-danger">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          Web Crypto is unavailable here. Serve the page over https or localhost.
        </p>
      ) : null}

      {/* Step 1 - pick the type, which decides everything below. */}
      <Card>
        <CardBody className="gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Algorithm type</span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ALGORITHM_KINDS.map((option) => {
                const active = option.id === kind;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setKind(option.id);
                      setAlgorithmId(algorithmsOfKind(option.id)[0].id);
                    }}
                    className={cn(
                      "rounded-xl border px-3.5 py-2.5 text-left transition-colors",
                      active
                        ? "border-brand bg-brand/10"
                        : "border-line bg-surface-2 hover:border-brand/40",
                    )}
                  >
                    <span className={cn("block text-sm font-semibold", active ? "text-brand" : "text-content")}>
                      {option.label}
                    </span>
                    <span className="block text-xs leading-snug text-muted">{option.blurb}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2 - the algorithms that belong to that type. */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <Field label="Algorithm" className="sm:max-w-xs sm:flex-1" hint={spec.note}>
              {(props) => (
                <Select {...props} value={spec.id} onChange={(e) => setAlgorithmId(e.target.value)}>
                  {options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <div className="flex flex-wrap items-center gap-2 sm:pb-[1.375rem]">
              <SegmentedControl<DigestFormat>
                ariaLabel="Digest format"
                value={format}
                onChange={setFormat}
                options={[
                  { value: "hex", label: "Hex" },
                  { value: "base64", label: "Base64" },
                  { value: "base64url", label: "URL" },
                ]}
              />
              <Badge tone="neutral" title="Computed by the browser's built-in Web Crypto API.">
                Web Crypto
              </Badge>
            </div>
          </div>
        </CardBody>
      </Card>

      {spec.params.length > 0 ? (
        <Card>
          <CardHeader title={`${spec.label} parameters`} />
          <CardBody>{spec.params.map(renderParam)}</CardBody>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-h-[24rem]">
          <CardHeader
            title="Input"
            subtitle={
              source === "file"
                ? file
                  ? `${file.name} - ${formatBytes(file.size)}`
                  : "No file chosen"
                : `${text.length} chars`
            }
            actions={
              <>
                <SegmentedControl<Source>
                  ariaLabel="Input source"
                  size="sm"
                  disabled={!canUseFile}
                  value={canUseFile ? source : "text"}
                  onChange={setSource}
                  options={[
                    { value: "text", label: "Text" },
                    { value: "file", label: "File" },
                  ]}
                />
                <Button
                  size="icon"
                  variant="ghost"
                  title="Clear"
                  disabled={!text && !file}
                  onClick={() => {
                    setText("");
                    setFile(null);
                    setDigest("");
                  }}
                >
                  <Eraser className="h-4 w-4" />
                </Button>
              </>
            }
          />
          <CardBody
            onDragOver={(e) => {
              if (!canUseFile) return;
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              if (!canUseFile) return;
              e.preventDefault();
              setDragging(false);
              pickFile(e.dataTransfer.files?.[0] ?? null);
            }}
          >
            <input
              ref={fileRef}
              type="file"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                pickFile(e.target.files?.[0] ?? null);
                e.target.value = "";
              }}
            />

            {source === "text" || !canUseFile ? (
              <>
                <TextArea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type or paste the input. Drop a file here to switch to file mode."
                  aria-label="Text to hash"
                  className={cn("min-h-[15rem] flex-1", dragging && "border-brand ring-2 ring-brand/35")}
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-subtle">Samples:</span>
                  {samples.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setSource("text");
                        setText(sample.text);
                      }}
                      className={SAMPLE_BUTTON_CLASS}
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={cn(
                  "flex min-h-[18rem] flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-6 text-center transition-colors hover:border-brand",
                  dragging && "border-brand bg-brand/5",
                )}
              >
                <FileUp className="h-7 w-7 text-subtle" aria-hidden="true" />
                <span className="text-sm font-medium text-content">
                  {file ? file.name : "Drop a file here, or click to choose one"}
                </span>
                <span className="text-xs text-muted">
                  {file ? formatBytes(file.size) : "The file never leaves your machine"}
                </span>
              </button>
            )}
          </CardBody>
        </Card>

        <Card className="min-h-[24rem]">
          <CardHeader
            title={spec.label}
            subtitle={
              busy
                ? "Working..."
                : digest
                  ? `${digest.length} chars - ${digest.length * (format === "hex" ? 4 : 6)} bit`
                  : "Waiting for input"
            }
            actions={
              <>
                <Badge tone={error ? "danger" : digest ? "ok" : "neutral"}>
                  {error ? "Error" : digest ? format.toUpperCase() : "Empty"}
                </Badge>
                <CopyButton value={digest} compact variant="ghost" />
              </>
            }
          />
          <CardBody>
            <output
              className="code-font min-h-[6rem] break-all rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[13px] leading-relaxed text-content"
              aria-live="polite"
            >
              {digest || <span className="text-subtle">The result appears here.</span>}
            </output>

            {error ? (
              <p role="alert" className="rounded-lg border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </p>
            ) : null}

            <Field
              label="Compare with an expected value"
              hint="Spacing, colons and casing are ignored."
            >
              {(props) => (
                <Input
                  {...props}
                  className="code-font"
                  value={expected}
                  onChange={(e) => setExpected(e.target.value)}
                  placeholder="Paste the expected digest or hash"
                />
              )}
            </Field>

            {comparing ? (
              <p
                role="status"
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                  matches ? "border-ok/35 bg-ok/10 text-ok" : "border-danger/35 bg-danger/10 text-danger",
                )}
              >
                {matches ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                {matches ? "They match." : "They do not match."}
              </p>
            ) : null}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
