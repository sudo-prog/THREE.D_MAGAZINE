// Bundles the viewer shell, the booklet renderer, Three.js r162 and
// the Geist Mono typeface (as a data URL) into one IIFE that make-book.mjs
// inlines into every book.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const outfile = path.resolve(here, "../plugins/threed-magazine/skills/threed-magazine/runtime/threed-magazine.js");

await build({
  absWorkingDir: here,
  entryPoints: ["src/viewer.js"],
  bundle: true,
  format: "iife",
  target: ["es2022"],
  outfile,
  minify: true,
  loader: { ".woff2": "dataurl" },
  legalComments: "eof",
  banner: {
    js: "/*! THREE.D MAGAZINE viewer. Three.js r162, Copyright © 2010-2024 three.js authors, MIT License. Geist Mono typeface, Copyright 2023 Vercel in collaboration with basement.studio, SIL Open Font License 1.1. Viewer: MIT. */",
  },
});
console.log("Built", path.relative(process.cwd(), outfile));
