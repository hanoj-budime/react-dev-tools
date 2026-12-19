import { useMemo, useState } from "react";
import { ClipboardPaste, ExternalLink, RotateCcw, Shuffle, Sparkles } from "lucide-react";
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
  Select,
  TextArea,
} from "@/components/ui";
import { useToast } from "@/app/providers/ToastProvider";
import { useLocalStorage } from "@/lib/hooks";
import { TOOLS } from "@/lib/tools";
import {
  EMPTY_CONFIG,
  RESPONSE_TYPES,
  ROUTE_PATHS,
  SCOPE_OPTIONS,
  buildUrl,
  parseUrl,
  randomToken,
  validate,
  type CognitoConfig,
  type ResponseType,
} from "./utils/cognito";
import { cn } from "@/lib/cn";

const TOOL = TOOLS.find((t) => t.id === "cognito-hosted-ui")!;

export function CognitoHostedUiPage() {
  const { notify } = useToast();
  // Merge over the defaults: a config stored by an older build may be missing keys.
  const [config, setConfig] = useLocalStorage<CognitoConfig>("cognito.config", EMPTY_CONFIG, (stored) => ({
    ...EMPTY_CONFIG,
    ...(stored && typeof stored === "object" ? (stored as Partial<CognitoConfig>) : {}),
  }));
  const [rawUrl, setRawUrl] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const errors = useMemo(() => validate(config), [config]);
  const generatedUrl = useMemo(() => buildUrl(config), [config]);
  const showErrors = touched;

  function patch(partial: Partial<CognitoConfig>) {
    setTouched(true);
    setConfig((c) => ({ ...c, ...partial }));
  }

  function toggleScope(scope: string) {
    setTouched(true);
    setConfig((c) => ({
      ...c,
      scopes: c.scopes.includes(scope) ? c.scopes.filter((s) => s !== scope) : [...c.scopes, scope],
    }));
  }

  function handleRawChange(value: string) {
    setRawUrl(value);
    const { config: next, error } = parseUrl(value, config);
    setParseError(value.trim() ? error : null);
    if (!error && value.trim()) {
      setTouched(true);
      setConfig(next);
    }
  }

  async function pasteUrl() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        notify("The clipboard is empty.", "warning");
        return;
      }
      handleRawChange(text);
    } catch {
      notify("The browser blocked clipboard access. Paste with Ctrl V instead.", "error");
    }
  }

  function reset() {
    setConfig(EMPTY_CONFIG);
    setRawUrl("");
    setParseError(null);
    setTouched(false);
    notify("Form reset.", "info");
  }

  function openGenerated() {
    if (!generatedUrl) return;
    window.open(generatedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        icon={TOOL.icon}
        accent={TOOL.accent}
        title={TOOL.name}
        description="Parse an existing authorization URL, or assemble one field by field."
        actions={
          <Button size="sm" onClick={reset} title="Clear every field">
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* ----------------------------------------------------- left column */}
        <Card className="lg:row-span-2">
          <CardHeader
            title="Configuration"
            subtitle="Fields marked * are required"
            actions={<Badge tone={Object.keys(errors).length ? "warn" : "ok"}>
              {Object.keys(errors).length ? `${Object.keys(errors).length} to fix` : "Ready"}
            </Badge>}
          />
          <CardBody className="gap-4">
            <Field
              label="Cognito domain"
              required
              error={showErrors ? errors.domain : null}
              hint="The domain of your user pool, including https://"
            >
              {(props) => (
                <Input
                  {...props}
                  value={config.domain}
                  placeholder="https://your-domain.auth.eu-west-1.amazoncognito.com"
                  onChange={(e) => patch({ domain: e.target.value.trim() })}
                />
              )}
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Route path">
                {(props) => (
                  <Select {...props} value={config.routePath} onChange={(e) => patch({ routePath: e.target.value })}>
                    {ROUTE_PATHS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>

              <Field label="Response type" required>
                {(props) => (
                  <Select
                    {...props}
                    value={config.responseType}
                    onChange={(e) => patch({ responseType: e.target.value as ResponseType })}
                  >
                    {RESPONSE_TYPES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>

            <Field label="Client id" required error={showErrors ? errors.clientId : null}>
              {(props) => (
                <Input
                  {...props}
                  className="code-font"
                  value={config.clientId}
                  placeholder="1h57kf5cpq17m0eml12eg7nnnn"
                  onChange={(e) => patch({ clientId: e.target.value.trim() })}
                />
              )}
            </Field>

            <Field
              label="Redirect URI"
              required
              error={showErrors ? errors.redirectUri : null}
              action={
                <button
                  type="button"
                  onClick={() => patch({ redirectUri: "https://oidcdebugger.com/debug" })}
                  className="text-xs font-medium text-brand hover:underline"
                >
                  Use OIDC Debugger
                </button>
              }
            >
              {(props) => (
                <Input
                  {...props}
                  value={config.redirectUri}
                  placeholder="https://example.com/callback"
                  onChange={(e) => patch({ redirectUri: e.target.value.trim() })}
                />
              )}
            </Field>

            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Scopes</legend>
              <div className="flex flex-wrap gap-2">
                {SCOPE_OPTIONS.map((scope) => {
                  const active = config.scopes.includes(scope);
                  return (
                    <button
                      key={scope}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleScope(scope)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 hover:-translate-y-px",
                        active
                          ? "border-transparent bg-brand text-brand-fg shadow-sm"
                          : "border-line bg-surface-2 text-muted hover:text-content",
                      )}
                    >
                      {scope}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <Field label="Identity provider" hint="Optional - e.g. Google, LoginWithAmazon or a SAML provider name">
              {(props) => (
                <Input
                  {...props}
                  value={config.identityProvider}
                  placeholder="Google"
                  onChange={(e) => patch({ identityProvider: e.target.value })}
                />
              )}
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="State"
                hint="Optional CSRF token echoed back to you"
                action={
                  <button
                    type="button"
                    onClick={() => patch({ state: randomToken() })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                  >
                    <Shuffle className="h-3 w-3" />
                    Generate
                  </button>
                }
              >
                {(props) => (
                  <Input
                    {...props}
                    className="code-font"
                    value={config.state}
                    onChange={(e) => patch({ state: e.target.value.trim() })}
                  />
                )}
              </Field>

              <Field
                label="Nonce"
                hint="Optional replay protection for id tokens"
                action={
                  <button
                    type="button"
                    onClick={() => patch({ nonce: randomToken() })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                  >
                    <Shuffle className="h-3 w-3" />
                    Generate
                  </button>
                }
              >
                {(props) => (
                  <Input
                    {...props}
                    className="code-font"
                    value={config.nonce}
                    onChange={(e) => patch({ nonce: e.target.value.trim() })}
                  />
                )}
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_9rem]">
              <Field label="PKCE code challenge" hint="Optional - paste the challenge derived from your verifier">
                {(props) => (
                  <Input
                    {...props}
                    className="code-font"
                    value={config.codeChallenge}
                    onChange={(e) => patch({ codeChallenge: e.target.value.trim() })}
                  />
                )}
              </Field>
              <Field label="Method">
                {(props) => (
                  <Select
                    {...props}
                    value={config.codeChallengeMethod}
                    onChange={(e) => patch({ codeChallengeMethod: e.target.value as "S256" | "plain" })}
                  >
                    <option value="S256">S256</option>
                    <option value="plain">plain</option>
                  </Select>
                )}
              </Field>
            </div>
          </CardBody>
        </Card>

        {/* ---------------------------------------------------- right column */}
        <Card>
          <CardHeader
            title="Paste an existing URL"
            subtitle="The fields on the left fill in automatically"
            actions={
              <Button size="icon" variant="ghost" title="Paste from clipboard" onClick={pasteUrl}>
                <ClipboardPaste className="h-4 w-4" />
              </Button>
            }
          />
          <CardBody>
            <TextArea
              rows={5}
              value={rawUrl}
              onChange={(e) => handleRawChange(e.target.value)}
              placeholder="https://your-domain.auth.eu-west-1.amazoncognito.com/login?response_type=code&..."
              aria-label="Existing Hosted UI URL"
              className="min-h-[7rem] text-[13px]"
            />
            {parseError ? (
              <p role="alert" className="text-xs text-warn">
                {parseError}
              </p>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Generated URL"
            subtitle={generatedUrl ? `${generatedUrl.length} characters` : "Fill in the required fields"}
            actions={
              <>
                <CopyButton value={generatedUrl} compact variant="ghost" />
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={!generatedUrl}
                  onClick={openGenerated}
                  title="Open in a new tab"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </>
            }
          />
          <CardBody>
            <TextArea
              readOnly
              rows={5}
              value={generatedUrl}
              placeholder="The URL appears here as soon as the required fields are valid."
              aria-label="Generated Hosted UI URL"
              className="min-h-[7rem] bg-surface-2/70 text-ok"
            />

            {generatedUrl ? (
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                Updates live as you edit the form.
              </p>
            ) : (
              <ul className="flex flex-col gap-1 text-xs text-muted">
                {Object.values(errors).map((message) => (
                  <li key={message}>- {message}</li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
