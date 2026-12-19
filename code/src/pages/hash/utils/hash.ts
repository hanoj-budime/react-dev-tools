export type AlgorithmKind = "checksum" | "hmac";
export type DigestFormat = "hex" | "base64" | "base64url";

export const ALGORITHM_KINDS: { id: AlgorithmKind; label: string; blurb: string }[] = [
  { id: "checksum", label: "Checksum", blurb: "An unkeyed digest of text or a file" },
  { id: "hmac", label: "HMAC", blurb: "A digest signed with a shared secret" },
];

export interface ParamSpec {
  id: string;
  label: string;
  hint?: string;
}

export interface AlgorithmSpec {
  id: string;
  label: string;
  kind: AlgorithmKind;
  note: string;
  params: ParamSpec[];
  /** Can hash a dropped file rather than typed text. */
  file?: boolean;
}

export const ALGORITHMS: AlgorithmSpec[] = [
  // ---------------------------------------------------------- checksum --
  { id: "SHA-1", label: "SHA-1", kind: "checksum", note: "160 bit - broken for signatures, fine for checksums", file: true, params: [] },
  { id: "SHA-256", label: "SHA-256", kind: "checksum", note: "256 bit - the sensible default", file: true, params: [] },
  { id: "SHA-384", label: "SHA-384", kind: "checksum", note: "384 bit - SHA-2 family", file: true, params: [] },
  { id: "SHA-512", label: "SHA-512", kind: "checksum", note: "512 bit - SHA-2 family", file: true, params: [] },

  // -------------------------------------------------------------- hmac --
  ...(["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const).map((id) => ({
    id: `HMAC-${id}`,
    label: `HMAC-${id}`,
    kind: "hmac" as const,
    note: `Keyed digest using ${id}`,
    file: true,
    params: [
      { id: "key", label: "Secret key", hint: "Stays in this page; sample keys are for testing only" },
    ],
  })),
];

export const algorithmsOfKind = (kind: AlgorithmKind) => ALGORITHMS.filter((a) => a.kind === kind);

export const algorithmById = (id: string): AlgorithmSpec =>
  ALGORITHMS.find((a) => a.id === id) ?? ALGORITHMS[1];

export type ParamValues = Record<string, string>;

export function defaultParams(spec: AlgorithmSpec): ParamValues {
  return Object.fromEntries(spec.params.map((p) => [p.id, ""]));
}

/* ------------------------------------------------------------ helpers ---- */

export const cryptoAvailable = (): boolean =>
  typeof crypto !== "undefined" && typeof crypto.subtle?.digest === "function";

const encoder = new TextEncoder();

export function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Re-presents a hex digest in the chosen output format. */
export function presentDigest(hex: string, format: DigestFormat): string {
  if (format === "hex") return hex;
  const bytes = hexToBytes(hex);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  const base64 = btoa(binary);
  return format === "base64" ? base64 : base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Strips the spacing and casing people paste around a published checksum. */
export function normaliseDigest(value: string): string {
  return value.trim().replace(/[\s:]/g, "").toLowerCase();
}

export function digestsMatch(actual: string, expected: string): boolean {
  const a = normaliseDigest(actual);
  return a.length > 0 && a === normaliseDigest(expected);
}

export function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

const str = (params: ParamValues, id: string) => String(params[id] ?? "");

/* ---------------------------------------------------------------- run ---- */

export interface RunInput {
  spec: AlgorithmSpec;
  /** Raw bytes for checksum and HMAC. */
  data: Uint8Array;
  params: ParamValues;
}

export async function runAlgorithm({ spec, data, params }: RunInput): Promise<string> {
  switch (spec.kind) {
    case "checksum": {
      if (spec.id.startsWith("SHA-")) {
        const buf = await crypto.subtle.digest(spec.id, data as BufferSource);
        return bytesToHex(new Uint8Array(buf));
      }
      throw new Error(`Unknown checksum ${spec.id}.`);
    }

    case "hmac": {
      const secret = str(params, "key");
      if (!secret) throw new Error("HMAC is a keyed hash, so a secret key is required.");
      const hash = spec.id.replace("HMAC-", "");
      const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash },
        false,
        ["sign"],
      );
      const buf = await crypto.subtle.sign("HMAC", key, data as BufferSource);
      return bytesToHex(new Uint8Array(buf));
    }

  }
}
