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
  encodeOnly?: boolean;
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
  return doc.body.textContent ?? "";
}

/** Removes every tag and returns the remaining text. */
export function htmlStrip(text: string): string {
  const doc = new DOMParser().parseFromString(text, "text/html");
  return (doc.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
}

/* --------------------------------------------------------- Base32 ---- */

const B32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(text: string): string {
  const bytes = utf8ToBytes(text);
  let bits = 0;
  let value = 0;
  let out = "";

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32_ALPHABET[(value << (5 - bits)) & 31];
  while (out.length % 8 !== 0) out += "=";
  return out;
}

export function base32Decode(text: string): string {
  const cleaned = text.trim().replace(/\s+/g, "").replace(/=+$/, "").toUpperCase();
  if (!cleaned) return "";
  if (!/^[A-Z2-7]+$/.test(cleaned)) throw new Error("Base32 uses the letters A-Z and the digits 2-7 only.");

  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (const ch of cleaned) {
    value = (value << 5) | B32_ALPHABET.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return bytesToUtf8(new Uint8Array(out));
}

/* --------------------------------------------------------- Base58 ---- */

/** Bitcoin alphabet: no 0, O, I or l, so a digest is safe to read aloud. */
const B58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function base58Encode(text: string): string {
  const bytes = utf8ToBytes(text);
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;

  const digits: number[] = [0];
  for (let i = zeros; i < bytes.length; i += 1) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j += 1) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }

  return "1".repeat(zeros) + digits.reverse().map((d) => B58_ALPHABET[d]).join("");
}

export function base58Decode(text: string): string {
  const cleaned = text.trim().replace(/\s+/g, "");
  if (!cleaned) return "";

  let zeros = 0;
  while (zeros < cleaned.length && cleaned[zeros] === "1") zeros += 1;

  const bytes: number[] = [0];
  for (let i = zeros; i < cleaned.length; i += 1) {
    const index = B58_ALPHABET.indexOf(cleaned[i]);
    if (index < 0) throw new Error(`"${cleaned[i]}" is not a Base58 character (0, O, I and l are excluded).`);
    let carry = index;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 255;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 255);
      carry >>= 8;
    }
  }

  const out = new Uint8Array(zeros + bytes.length);
  out.set(bytes.reverse(), zeros);
  return bytesToUtf8(out);
}

/* ------------------------------------------------------- Hex dump ---- */

/** Classic offset / hex / ASCII dump, 16 bytes to a row. */
export function hexDump(text: string): string {
  const bytes = utf8ToBytes(text);
  const rows: string[] = [];

  for (let i = 0; i < bytes.length; i += 16) {
    const slice = Array.from(bytes.slice(i, i + 16));
    const hex = slice.map((b) => b.toString(16).padStart(2, "0"));
    const left = hex.slice(0, 8).join(" ").padEnd(23, " ");
    const right = hex.slice(8).join(" ").padEnd(23, " ");
    const ascii = slice.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ".")).join("");
    rows.push(`${i.toString(16).padStart(8, "0")}  ${left}  ${right}  |${ascii}|`);
  }

  return rows.join("\n");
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
    id: "base32",
    label: "Base32",
    hint: "RFC 4648 alphabet, A-Z and 2-7",
    encode: base32Encode,
    decode: base32Decode,
  },
  {
    id: "base58",
    label: "Base58",
    hint: "Bitcoin alphabet - no 0, O, I or l",
    encode: base58Encode,
    decode: base58Decode,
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
    id: "html-strip",
    label: "HTML strip (decode only)",
    hint: "Removes every tag and leaves the text",
    decodeOnly: true,
    encode: () => {
      throw new Error("Stripping tags only works one way.");
    },
    decode: htmlStrip,
  },
  {
    id: "hexdump",
    label: "Hex dump (encode only)",
    hint: "Offset, hex bytes and ASCII, 16 per row",
    encodeOnly: true,
    encode: hexDump,
    decode: () => {
      throw new Error("A hex dump cannot be turned back into text here - use Hex instead.");
    },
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
