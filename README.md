![THREE.D MAGAZINE: a PDF to an agent, a book in seconds. A booklet cover bends in 3D beside the title.](evidence/cover.png)

**THREE.D MAGAZINE is an agent skill that turns a PDF or a folder of page images into a 3D booklet you page through in the browser.**

**Try it:** [page through a live booklet](https://threed-magazine.pages.dev). [中文说明](README.zh-CN.md)

## What it does

### Pages turn like paper

Each page bends as it turns, catches the light, and casts a shadow on the page underneath. The paper has a grain texture.

![An THREE.D MAGAZINE booklet mid-turn: a page curls over the spine and catches the light](evidence/hero-mid-turn.png)

### Ways to turn a page

- Drag a page. Let go and it falls the rest of the way at the speed you gave it, or drops back if you did not pull it far enough.
- Click a page to turn it.
- Press and hold on a page to keep turning. Each turn comes faster than the one before.
- Press the left and right arrow keys to turn one page. Press Home for the front cover and End for the back cover.

### Covers

The first page is the front cover and opens closed, like a real booklet. The last page is the back cover.

### Phones

Portrait screens show one page at a time, using the single-page mobile renderer. A Single / Spread switch sits under the page numbers. Switching keeps you on the page you were reading.

<p align="center"><img src="evidence/portrait-single.png" width="280" alt="A portrait screen: one page at a time, with the Single / Spread switch under the page numbers"></p>

### PDFs and image folders

- Give it a PDF, scanned PDFs included, or a folder of PNG, JPG, WebP or AVIF pages.
- Pages in a different shape are shown whole on a paper-coloured margin. They are never cropped or stretched.
- A 60-page NASA graphics standards manual went from PDF to finished booklet in 19 seconds.

### Claude Code and Codex

THREE.D MAGAZINE installs as a Claude Code plugin or as a Codex skill. Any other agent that can read a `SKILL.md` and run Node.js can use it too.

The result is one `.html` file with the pages, renderer and grain inside. It makes no network requests, so you can email it or put it on any static host.

## Install

### Claude Code

```sh
/plugin marketplace add sudo-prog/THREE.D_MAGAZINE
/plugin install threed-magazine
```

From a local clone, use the folder path instead: `/plugin marketplace add ./plugins/threed-magazine`. The skill is invoked as `/threed-magazine`, and Claude also uses it on its own when you ask for a flipbook, zine or booklet.

### Codex

Codex loads skills from `~/.codex/skills`. Copy the skill folder there and restart Codex:

```sh
git clone https://github.com/sudo-prog/THREE.D_MAGAZINE
cp -R THREE.D_MAGAZINE/plugins/threed-magazine/skills/threed-magazine ~/.codex/skills/threed-magazine
```

Then ask Codex for a flipbook, or mention `$threed-magazine`.

### Other agents, or by hand

The skill is the folder `plugins/threed-magazine/skills/threed-magazine`. It needs only Node.js 18 or newer. Point your agent at its `SKILL.md`, or run the command yourself.

## Use

Ask your agent "make a flipbook from `portfolio.pdf`", or run the command:

```sh
node scripts/make-book.mjs --input <folder-or-pdf> --out <book.html> [--title "My zine"] [--lang en|zh] [--portrait single|spread]
```

`scripts/make-book.mjs` at the repository root forwards to `plugins/threed-magazine/skills/threed-magazine/scripts/make-book.mjs`. `--lang zh` shows the viewer interface in Chinese; the default is English. Try it on the bundled demo:

```sh
node scripts/make-book.mjs --input examples/demo-pages --out demo.html --title "THREE.D MAGAZINE demo"
```

When something fails, the command prints `Error:` with the cause and the fix, then exits with code 1.

## Page rules

- Order is the file name in natural order (`2.png` before `10.png`). The first page is the front cover, the last is the back cover.
- An odd page count gets one blank page at the end.
- PNG, JPG, WebP and AVIF are supported. Other files are skipped and listed.
- The page shape is width : height = **1 : 1.377** (for example 1440 × 1983 px). Other ratios are shown whole on a paper-coloured margin, never cropped or stretched.
- PDF pages are converted to 1440 px wide JPGs with Poppler's `pdftoppm` when it is installed, otherwise with pdf.js (run `npm install` in the skill folder once). `--pdf-engine pdftoppm|pdfjs` forces one.
- Landscape screens show the two-page spread. Portrait screens open with the single-page mobile renderer and show a Single / Spread switch under the page numbers; `--portrait spread` opens portrait screens on the spread instead.

## Limits

- Needs WebGL. Very old browsers or browsers with hardware acceleration turned off show a load error.
- Every page is embedded, so a 60-page book of large PNGs can pass 100 MB. JPG pages around 1440 px wide keep it small.

## Repository layout

```text
.claude-plugin/marketplace.json     Claude Code marketplace entry
plugins/threed-magazine/                   the installable plugin
  .claude-plugin/plugin.json
  skills/threed-magazine/
    SKILL.md                        instructions for the agent
    scripts/make-book.mjs           the command (no dependencies)
    runtime/threed-magazine.js             prebuilt viewer: booklet renderer + Three.js + viewer shell
    runtime/grain.webp              paper grain texture
    runtime/GEISTMONO-OFL.txt       licence of the Geist Mono typeface used by the viewer
    package.json                    optional pdf.js fallback dependencies
renderer/                           sources for runtime/threed-magazine.js
  src/book.js, loader.js, performance.js   page-turn booklet renderer and shader
  src/mobile-book.js                single page, portrait booklet renderer
  src/viewer.js                     THREE.D MAGAZINE viewer shell
  vendor/three.module.min.js        Three.js r162 (MIT)
  vendor/GeistMono-Variable.woff2   Geist Mono typeface (SIL OFL 1.1), embedded in the viewer

examples/demo-pages/                eight demo pages
evidence/                           screenshots and source verification
```

## Rebuild the viewer

```sh
npm install
npm run build           # writes plugins/threed-magazine/skills/threed-magazine/runtime/threed-magazine.js
```




## License

Mixed. THREE.D MAGAZINE's own code is MIT. Three.js is MIT. The Geist Mono typeface is SIL OFL 1.1. The paper grain texture is not covered by the MIT licence. [LICENSE](LICENSE) lists the files under each.
