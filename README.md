# React Dev Tools

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)]()

A single **React + TypeScript + Vite + Tailwind** application that bundles four developer
utilities behind one shell, one theme and one build.

👉 **Live:** https://hanoj-budime.github.io/react-dev-tools/

| Tool | Route | What it does |
| --- | --- | --- |
| Encoder / Decoder | `/encoder-decoder` | URL, Base64, Base64URL, Hex, HTML entities, Unicode escapes, JWT decode |
| JSON Viewer & Editor | `/json-viewer` | Pretty print, minify, stringify, validate, collapsible tree, key/value/type search |
| Hash & HMAC | `/hash` | SHA-1/SHA-256/SHA-384/SHA-512 checksums and HMAC signatures using Web Crypto; text or file input, hex/Base64/Base64URL output, and digest comparison |
| Cognito Hosted UI | `/cognito-hosted-ui` | Parse and build AWS Cognito Hosted UI OAuth/OIDC authorization URLs, including state and PKCE |

Everything runs in the browser. No input is uploaded anywhere.

## Why one repository

This app replaces three separate repositories:

| Previous repository | Now |
| --- | --- |
| `react-encoder-decoder-editor` | `src/pages/encoder-decoder/` |
| `react-json-viewer-editor` | `src/pages/json-viewer/` |
| `react-cognito-hosted-ui-editor` | `src/pages/cognito-hosted-ui/` |

One `package.json`, one Tailwind theme, one header and footer, one deploy.
The old per-repository URLs still resolve: `/react-json-viewer-editor` and friends
redirect to the matching route.

## Getting started

```bash
cd code
npm install
npm run dev        # http://localhost:5173/react-dev-tools/
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck, production build, SPA 404 fallback |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run preview` | Serve the production build |
| `npm run deploy` | Build and publish `dist/` to GitHub Pages |

## Project structure

```
code/
├─ index.html                  # single entry point, pre-paint theme script
├─ scripts/spa-fallback.mjs    # copies dist/index.html -> dist/404.html for Pages deep links
├─ src/
│  ├─ main.tsx                 # BrowserRouter mounted at import.meta.env.BASE_URL
│  ├─ App.tsx                  # route table + providers
│  ├─ app/
│  │  ├─ layout/               # AppLayout, Header, Footer, ThemeToggle, CommandPalette
│  │  └─ providers/            # ThemeProvider (light/dark/system), ToastProvider
│  ├─ components/ui/           # Button, Card, Field, Inputs, SegmentedControl, CopyButton, ...
│  ├─ lib/                     # tools registry, shared hooks, cn()
│  ├─ pages/
│  │  ├─ home/
│  │  ├─ encoder-decoder/      # page + utils/codecs.ts
│  │  ├─ hash/                 # SHA checksums and HMAC via Web Crypto
│  │  ├─ json-viewer/          # page + components/ + context/ + utils/
│  │  ├─ cognito-hosted-ui/    # page + utils/cognito.ts
│  │  └─ not-found/
│  └─ styles/index.css         # design tokens as CSS custom properties
└─ tests/                      # Vitest specs for every tool's pure logic
```

### Adding a tool

1. Create `src/pages/<tool-id>/<ToolName>Page.tsx`, keeping pure logic in `utils/`.
2. Add an entry to `TOOLS` in `src/lib/tools.ts` - that single entry feeds the home
   grid, the header nav and the ⌘/Ctrl K palette.
3. Add a `<Route>` in `src/App.tsx`.
4. Add a spec under `tests/`.

### Theming

Colours are semantic tokens (`bg`, `surface`, `line`, `content`, `muted`, `brand`,
`ok`, `warn`, `danger`) defined once in `src/styles/index.css` and mapped in
`tailwind.config.cjs`. Use `bg-surface` / `text-muted`, never `bg-white` or
`text-gray-500`, so light and dark stay in step.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| `Ctrl`/`⌘` + `K` | Open the tool switcher |
| `Enter` / `Shift`+`Enter` | Next / previous match in JSON search |
| `Esc` | Close the palette, clear the JSON search |

## License

MIT - see [LICENSE](LICENSE).
