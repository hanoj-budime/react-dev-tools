/**
 * Codec registry for the Encoder / Decoder tool.
 *
 * Every codec exposes `encode` and `decode`. Codecs that only make sense one
 * way (JWT) set `decodeOnly` and throw from `encode`.
 */

export interface CodecResult {
  value: string;
  error: string | null;
}

export interface Codec {
  id: string;
  label: string;
  hint: string;
  decodeOnly?: boolean;
  encode: (input: string) => string;
  decode: (input: string) => string;
}

/* ---------------------------------------------------------------- UTF-8 ---- */

function utf8ToBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

function bytesToBinaryString(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) out += String.fromCharCode(bytes[i]);
  return out;
}

function binaryStringToBytes(binary: string): Uint8Array {
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/* --------------------------------------------------------------- Base64 ---- */

/** UTF-8 safe Base64 encode (btoa alone breaks on non-Latin1 characters). */
export function base64Encode(text: string): string {
  return btoa(bytesToBinaryString(utf8ToBytes(text)));
}

export function base64Decode(text: string): string {
  const cleaned = text.trim().replace(/\s+/g, "");
  if (!cleaned) return "";
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned)) {
    throw new Error("Not a valid Base64 string.");
  }
  return bytesToUtf8(binaryStringToBytes(atob(cleaned)));
}

export function base64UrlEncode(text: string): string {
  return base64Encode(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64UrlDecode(text: string): string {
  const cleaned = text.trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = cleaned + "=".repeat((4 - (cleaned.length % 4)) % 4);
  return base64Decode(padded);
}

/* ------------------------------------------------------------------ Hex ---- */

export function hexEncode(text: string): string {
  return Array.from(utf8ToBytes(text))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function hexDecode(text: string): string {
  const cleaned = text.trim().replace(/(0x|\\x|\s|:|-)/gi, "");
  if (!cleaned) return "";
  if (!/^[0-9a-f]+$/i.test(cleaned)) throw new Error("Hex input may only contain 0-9 and a-f.");
  if (cleaned.length % 2 !== 0) throw new Error("Hex input must have an even number of characters.");
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return bytesToUtf8(bytes);
}

/* ------------------------------------------------------------ HTML ---- */

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function htmlEncode(text: string): string {
  return text.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

export function htmlDecode(text: string): string {
  const doc = new DOMParser().parseFromString(text, "text/html");
  return doc.documentElement.textContent ?? "";
}

/* --------------------------------------------------------- Unicode ---- */

export function unicodeEscape(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      if (code < 128) return ch;
      if (code > 0xffff) {
        // Surrogate pair.
        return ch
          .split("")
          .map((u) => `\\u${u.charCodeAt(0).toString(16).padStart(4, "0")}`)
          .join("");
      }
      return `\\u${code.toString(16).padStart(4, "0")}`;
    })
    .join("");
}

export function unicodeUnescape(text: string): string {
  return text.replace(/\\u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/* -------------------------------------------------------------- JWT ---- */

export function jwtDecode(token: string): string {
  const parts = token.trim().split(".");
  if (parts.length < 2) {
    throw new Error("A JWT needs at least a header and a payload separated by '.'.");
  }
  const [header, payload] = parts;
  const read = (segment: string, name: string) => {
    try {
      return JSON.parse(base64UrlDecode(segment));
    } catch {
      throw new Error(`The JWT ${name} is not valid Base64URL-encoded JSON.`);
    }
  };

  return JSON.stringify(
    {
      header: read(header, "header"),
      payload: read(payload, "payload"),
      signature: parts[2] ? `${parts[2].slice(0, 12)}... (not verified)` : "(none)",
    },
    null,
    2,
  );
}

/* --------------------------------------------------------- Registry ---- */

export const CODECS: Codec[] = [
  {
    id: "url",
    label: "URL component",
    hint: "encodeURIComponent - escapes &, =, ? and /",
    encode: (t) => encodeURIComponent(t),
    decode: (t) => decodeURIComponent(t),
  },
  {
    id: "url-full",
    label: "Full URL",
    hint: "encodeURI - keeps reserved URL characters intact",
    encode: (t) => encodeURI(t),
    decode: (t) => decodeURI(t),
  },
  {
    id: "base64",
    label: "Base64",
    hint: "Standard Base64, UTF-8 safe",
    encode: base64Encode,
    decode: base64Decode,
  },
  {
    id: "base64url",
    label: "Base64URL",
    hint: "URL-safe alphabet, padding stripped",
    encode: base64UrlEncode,
    decode: base64UrlDecode,
  },
  {
    id: "hex",
    label: "Hex",
    hint: "UTF-8 bytes as hexadecimal",
    encode: hexEncode,
    decode: hexDecode,
  },
  {
    id: "html",
    label: "HTML entities",
    hint: "Escapes & < > \" '",
    encode: htmlEncode,
    decode: htmlDecode,
  },
  {
    id: "unicode",
    label: "Unicode escape",
    hint: "Non-ASCII characters as \\uXXXX",
    encode: unicodeEscape,
    decode: unicodeUnescape,
  },
  {
    id: "jwt",
    label: "JWT (decode only)",
    hint: "Shows header and payload - signature is NOT verified",
    decodeOnly: true,
    encode: () => {
      throw new Error("Signing a JWT needs a secret, so encoding is not supported here.");
    },
    decode: jwtDecode,
  },
];

export const codecById = (id: string): Codec => CODECS.find((c) => c.id === id) ?? CODECS[0];

/** Runs a codec and normalises thrown errors into a result object. */
export function runCodec(codec: Codec, mode: "encode" | "decode", input: string): CodecResult {
  if (!input) return { value: "", error: null };
  try {
    const value = mode === "encode" ? codec.encode(input) : codec.decode(input);
    return { value, error: null };
  } catch (err) {
    return { value: "", error: err instanceof Error ? err.message : "Conversion failed." };
  }
}
