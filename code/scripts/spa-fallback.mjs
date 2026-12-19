// GitHub Pages serves 404.html for unknown paths. Copying index.html there lets
// the SPA router handle deep links such as /react-dev-tools/json-viewer.
import { copyFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const index = resolve(root, "dist/index.html");
const fallback = resolve(root, "dist/404.html");

if (!existsSync(index)) {
  console.error("spa-fallback: dist/index.html not found - run the build first.");
  process.exit(1);
}
copyFileSync(index, fallback);
console.log("spa-fallback: wrote dist/404.html");
