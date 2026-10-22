# THREE.D MAGAZINE MAKE — Build Spec

Status: **spec** · Target folder: `THREE.D MAGAZINE_MAKE/`
Reference: `../docs/THREED-MAGAZINE-MAKE/ios-preview-research.md`

## 0. Concept

One self-contained offline web app. The user assembles loose pages
iOS-Preview-style, then presses play and the pages assemble into a
THREE.D MAGAZINE booklet (OpenZine 3D renderer, reused as-is).

Two modes in one screen:

1. **MAKE mode** — iOS Preview look. Import, arrange, edit pages.
2. **BOOK mode** — the existing OpenZine 3D booklet, read-only.

## 1. Layout

```
+----------------------------------------------------------+
| +        TITLE              [grid]            [play]     |  <- nav bar 44pt + safe-area
+----------------------------------------------------------+
|                                                |         |
|                                                |  side   |
|              stage                             |  panel  |
|         (reader / page canvas)                 |  280pt  |
|                                                |         |
+----------------------------------------------------------+
|        page counter            prev  next              |  <- bottom bar 44pt
+----------------------------------------------------------+
```

- Side panel: `+` button in nav bar toggles it; drag handle on its
  left edge; on <700px it becomes a bottom sheet.
- Stage background: `--sheet #fcfcf9` (OpenZine paper) in BOOK mode;
  iOS `systemGrouped #f2f2f7` in MAKE mode.

## 2. Import (the `+` button, top-left)

Tap `+` → iOS sheet slides up (spring stiffness 250, damping 25, mass 0.8).

Two rows, iOS-style:

| Row | Symbol | Label | Action |
|---|---|---|---|
| 1 | `photo.on.rectangle.angled` | Photo Library | `<input type=file accept="image/*" multiple>` |
| 2 | `folder` | Files | `<input type=file accept="image/*,.pdf" multiple>` |

Real iOS uses PHPicker / UIDocumentPicker; in a browser we use the
native file picker and label the rows to match.

Supporting actions below the two rows:
- `plus.rectangle.on.rectangle` **Scan** — same as Photo Library (device camera
  capture where supported).
- `doc.on.doc` **Paste from clipboard** — `navigator.clipboard.read()`.
- `trash` **Clear all pages** — destructive, confirms first.

Accepted: PNG, JPG, WebP, AVIF images; PDF (rendered to pages with
pdf.js; same fallback chain as `make-book.mjs`).

## 3. Reader — single page / side-by-side

- Full-bleed page, centred, with a soft shadow, on the grouped background.
- **Single**: one page fills the stage; swipe / ← → / tap edges.
- **Spread**: two pages side by side with a centre spine shadow.
- Toggle = `rectangle.grid.1x2` / `rectangle.grid.2x2` segmented control
  in the nav bar. Switching keeps the current page in view.
- Page number badge: `3 / 12`, SF Pro Text 15pt, `secondaryLabel`.
- Pinch to zoom (0.5×–4×) with double-tap reset.

## 4. Page canvas (the layout button)

`rectangle.grid.3x2` in the nav bar → the stage becomes a grid of all
pages: 4 columns on desktop, 2 on phone, 12px gutter, each tile a
page thumbnail with its number.

- Tap a tile → jump the reader to that page.
- Long-press / right-click a tile → row menu (§5).
- Drag a tile → reorder (iOS drag lift: scale 1.04, shadow, light haptic).

## 5. Side panel — page management

Collapsible list, one row per page:

```
[thumb]  Page 3            [≡ drag] [⋯]
```

Row menu (`⋯`):
- `arrow.uturn.left` / `arrow.uturn.right` — rotate 90°
- `crop` — crop (opens editor)
- `camera.filters` — recolour (opens editor)
- `doc.on.doc` — duplicate
- `doc.badge.plus` — insert blank page after
- `trash` — delete (confirm: destructive, 52pt row, `systemRed #FF3B30`)

Panel footer:
- `plus.circle.fill` **Add page** — appends a blank page
- `doc.badge.plus` **Insert page** — inserts at the current index
- `square.and.arrow.up` **Export .html** — runs the booklet build

Drag to reorder: HTML5 drag-and-drop, `dragstart` sets the index,
`dragover` shows a 2px `systemBlue` insertion line, drop commits and
re-renders. Keyboard: `↑`/`↓` with the row focused.

## 6. Editor

Opened from a row menu. Slides up as a sheet over the stage.

Tools (segmented, top of the sheet):

1. **Rotate** — `arrow.uturn.right` button, 90° each tap.
2. **Crop** — corner handles on the image, drag to the rect, live
   preview, `aspect-ratio` lock toggle (off / 1:1.377 / free).
   Committed with an offscreen canvas.
3. **Recolour** — iOS adjustment sliders, live preview:
   - Brightness `−100…+100`
   - Contrast `−100…+100`
   - Saturation `−100…+100`
   - Warmth (temperature) `−100…+100`
   - Tint `−100…+100`
   Plus a filter strip: Original, Mono, Noir, Sepia, Invert, Fade.
   Applied with CSS `filter` for preview, baked to canvas on Done.
4. **Markup** — pen / marker / pencil / eraser / lasso / ruler, colour
   swatches, stroke width. Canvas overlay; strokes kept as a separate
   layer so they survive re-crops.

Footer: `Cancel` (discard) · `Done` (commit). Done = soft haptic.

## 7. Assemble animation → BOOK mode

`play.fill` button in the nav bar.

Sequence (from the OpenZine demo):

1. Stage clears; each page is laid out as a flat card in the grid
   position it occupied (so the layout is preserved).
2. Cards lift (scale 0.7 → 1.0, opacity 0 → 1), staggered
   **60 ms per page**, easing `cubic-bezier(0.22, 1, 0.36, 1)`,
   **800 ms** each. Total `max(1500, 800 + (N-1)*60) ms`.
3. Cards converge toward centre, rotating to their booklet angle
   (left −π/8, right π/8, centre 0). Spring stiffness 280, damping 18.
4. A spine glow streak (2px, `systemBlue`, opacity 0.3) runs along the
   spine for 300 ms, offset +150 ms.
5. The 3D booklet mounts over the animation; the animation fades out
   and the reader takes over. Cover snap = stiffness 320, damping 18.

Haptics: light per page, medium on the cover.

## 8. Reusing the OpenZine renderer

`renderer/src/viewer.js` already exposes:

```js
window.flipBook = { getState, next, previous, goToPage, goToSpread, getMode, setMode };
```

It reads `window.THREED = { title, lang, grain, portrait, pageCount, pages }`
where `pages` is an array of data URLs and `pageCount` must equal
`pages.length` (even count, otherwise a blank page is appended).

**Plan:** build a `THREE.D MAGAZINE_MAKE/player.html` (a static copy of
the OpenZine viewer shell) and mount it into an `<iframe>` in BOOK mode.
The parent hands it the page data over `postMessage`; the player writes
`window.THREED` and boots. This keeps the proven renderer untouched and
gives MAKE mode its own independent DOM.

Grain texture and the renderer bundle are copied from
`../plugins/threed-magazine/skills/threed-magazine/runtime/`.

## 9. File layout

```
THREE.D_MAGAZINE_MAKE/
  index.html          app shell + all views
  css/app.css         iOS tokens + layout
  css/editor.css      sheet, sliders, markup toolbar
  js/state.js         page model, undo/redo, localStorage
  js/import.js        file → pages (image decode + pdf.js)
  js/reader.js        single/spread/zoom
  js/canvas.js        page grid + drag reorder
  js/panel.js         side panel + row menu
  js/editor.js        rotate / crop / recolour / markup
  js/assemble.js      play → assemble animation
  js/player.js        iframe bridge to the OpenZine renderer
  vendor/             pdf.js, renderer bundle, grain.webp
  player.html         static OpenZine viewer shell (copy)
  manifest.json       PWA manifest
  sw.js               offline cache
  icons/              192 + 512 + maskable
  README.md
```

Dependency-free vanilla JS. pdf.js is the only vendored library.

## 10. Design tokens

```css
:root{
  --system-bg:#fff; --system-grouped:#f2f2f7; --secondary-bg:#f2f2f7;
  --system-fill:#d1d1d6; --label:#000; --secondary-label:#8e8e93;
  --separator:rgba(198,198,200,.30); --tint:#007aff; --destructive:#ff3b30;
  --sheet:#fcfcf9;            /* OpenZine paper */
}
.dark{
  --system-bg:#000; --system-grouped:#1c1c1e; --secondary-bg:#1c1c1e;
  --system-fill:#555558; --label:#fff; --secondary-label:#ebebf5cc;
  --separator:rgba(58,58,60,.50); --tint:#0a84ff; --destructive:#ff453a;
  --sheet:#0b0b0c;
}
```

Fonts: `-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui`.
Radii: 4 / 8 / 10 / 12 / 20 (sheet).
Bars: 44pt + safe-area; tab-bar 83pt incl. 34pt safe area.
Materials: `ultraThinMaterial` = `rgba(255,255,255,.08)` + `blur(20px)`.

## 11. Non-negotiables

- No build step. Plain files, `python3 -m http.server` serves it.
- No network requests at runtime (pdf.js + renderer are vendored).
- Every image `onerror` → placeholder tile, never a broken stage.
- Undo/redo for every page mutation (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z).
- Persist the page set to `localStorage` (data URLs, capped at 8 MB).
- Keyboard: ←/→ page, ⌘Z undo, ⌘⇧Z redo, ⌘P play, Esc close sheet.
- Safe-area insets on all bars; `viewport-fit=cover`.
- Verify with `python3 -m http.server` + curl, and screenshot the
  running app in a headless browser — do not report done without it.
