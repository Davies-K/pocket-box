// Builds the Chrome extension into extension/dist. Load that folder in chrome://extensions (Load unpacked).
// Run with: npm run build:extension
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync } from "node:fs";

const out = "extension/dist";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: { background: "extension/src/background.ts", widget: "extension/src/widget.ts" },
  outdir: out,
  bundle: true,
  format: "iife",
  target: "chrome116",
  minify: true,
  legalComments: "none",
});
cpSync("extension/static", out, { recursive: true });
console.log("Built", out);
