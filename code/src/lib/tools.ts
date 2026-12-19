import { Braces, Fingerprint, KeyRound, Replace, type LucideIcon } from "lucide-react";

export interface ToolMeta {
  /** Stable id, also used for per-tool storage keys. */
  id: string;
  /** Route path, relative to the app base. */
  path: string;
  name: string;
  /** Short, one-word label used in the header nav. */
  navLabel: string;
  /** One-line summary used in nav and the command palette. */
  tagline: string;
  /** Longer copy for the home page card. */
  description: string;
  icon: LucideIcon;
  /** Tailwind classes for the card/nav accent. */
  accent: string;
  keywords: string[];
  badge?: "beta" | "new";
}

export const TOOLS: ToolMeta[] = [
  {
    id: "encoder-decoder",
    path: "/encoder-decoder",
    name: "Encoder / Decoder",
    navLabel: "Encode",
    tagline: "URL, Base64, Hex, HTML entities, JWT",
    description:
      "Convert text between URL, Base64, Base64URL, Hex, HTML entity and Unicode escape formats. Live conversion both ways, with JWT payload decoding built in.",
    icon: Replace,
    accent: "from-sky-500 to-blue-600",
    keywords: ["encode", "decode", "base64", "url", "hex", "html", "jwt", "unicode", "escape"],
  },
  {
    id: "json-viewer",
    path: "/json-viewer",
    name: "JSON Viewer & Editor",
    navLabel: "JSON",
    tagline: "Format, validate, search and explore JSON",
    description:
      "Paste, drop or load a JSON file to pretty-print, minify, stringify and validate it. Explore the result as a collapsible tree with path search and copy-to-clipboard.",
    icon: Braces,
    accent: "from-emerald-500 to-teal-600",
    keywords: ["json", "format", "pretty", "minify", "validate", "tree", "viewer", "editor", "stringify"],
  },
  {
    id: "hash",
    path: "/hash",
    name: "Hash & HMAC",
    navLabel: "Hash",
    tagline: "Checksums and keyed signatures",
    description:
      "Compute SHA-1, SHA-256, SHA-384 and SHA-512 digests of text or a dropped file, or sign with HMAC. Output as hex, Base64 or Base64URL and compare against a published checksum.",
    icon: Fingerprint,
    accent: "from-amber-500 to-orange-600",
    keywords: ["hash", "checksum", "sha", "sha256", "sha512", "hmac", "digest", "signature", "integrity"],
  },
  {
    id: "cognito-hosted-ui",
    path: "/cognito-hosted-ui",
    name: "Cognito Hosted UI",
    navLabel: "Cognito",
    tagline: "Build and parse AWS Cognito OAuth URLs",
    description:
      "Parse an existing AWS Cognito Hosted UI URL or build one from scratch - response type, client id, redirect URI, scopes, identity provider, state and PKCE.",
    icon: KeyRound,
    accent: "from-violet-500 to-fuchsia-600",
    keywords: ["aws", "cognito", "hosted ui", "oauth", "oidc", "authorize", "login", "pkce", "scope"],
  },
];

export const toolByPath = (path: string) => TOOLS.find((t) => t.path === path);

export const SITE = {
  name: "Dev Tools",
  author: "Hanoj Budime",
  repo: "https://github.com/hanoj-budime/react-dev-tools",
  issues: "https://github.com/hanoj-budime/react-dev-tools/issues",
  linkedin: "https://www.linkedin.com/in/hanoj-budime",
  github: "https://github.com/hanoj-budime",
  startYear: 2025,
};
