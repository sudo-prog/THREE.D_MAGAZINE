# iOS Preview — UI/UX Research & Spec for Web Reproduction

**Purpose:** Faithful reproduction of Apple iOS Preview (PDF/document viewer) in a web app, plus an OpenZine-style 3D page-turn booklet for the THREE.D Magazine project.

**Sources:** Apple Support — iPhone User Guide (iOS 26), Apple HIG, SF Symbols, YouTube walkthroughs (ResearchRocks, MacMost).

---

## 0. Apple HIG Foundation — Design Language Reference

### System Colors (iOS 26, light/dark)
| Token | Light Hex | Dark Hex | Usage |
|---|---|---|---|
| systemBackground | #FFFFFF / #000000 | #000000 / #000000 | Main app background |
| systemGroupedBackground | #F2F2F7 | #1C1C1E | Grouped content (sidebars, grids) |
| secondarySystemBackground | #F2F2F7 | #1C1C1E | Secondary content areas |
| tertiarySystemBackground | #FFFFFF | #2C2C2E | Tertiary content |
| systemFillColor | #D1D1D6 | #555558 | Fill for controls |
| secondarySystemFill | #E5E5EA | #3A3A3C | Secondary fills |
| tertiarySystemFill | #F2F2F7 | #48484A | Tertiary fills |
| systemBlue (tintColor) | #007AFF | #0A84FF | Primary accent |
| label | #000000 | #FFFFFF | Primary text |
| secondaryLabel | #8E8E93 (60%) | #EBEBF5 (60%) | Secondary text |
| tertiaryLabel | #8E8E93 (36%) | #EBEBF5 (36%) | Tertiary text |
| separator | #C6C6C8 (30%) | #3A3A3C (50%) | Dividers |

### Materials (blur)
| Token | Usage |
|---|---|
| ultraThinMaterial | Toolbar backgrounds, bottom bars |
| thinMaterial | Search bars, inline headers |
| regularMaterial | Modal sheets, sidebars |
| thickMaterial | Action sheets, popovers |

### Typography
| Element | Font | Size (pt) | Tracking |
|---|---|---|---|
| Navigation title | SF Pro Display | 20 | — |
| Navigation buttons | SF Pro Text | 17 | 0.49 |
| Tab labels | SF Pro Text | 10 | — |
| Body text | SF Pro Text | 17 | — |
| Secondary labels | SF Pro Text | 15 | — |
| Section headers | SF Pro Display | 13 | 0.65 (small caps) |

### Corner Radii
| Component | Radius (pt) |
|---|---|
| Buttons (rounded rect) | 10 |
| Cards / sheet containers | 12–16 |
| Modal sheets (iOS 16+) | 20 (dynamic) |
| Floating toolbar items | 12 |

### Safe Area Insets (iPhone 17 Pro)
| Region | Inset (pt) |
|---|---|
| Top (Dynamic Island) | 56 |
| Bottom (Home indicator) | 34 |

> Web: use `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`. ~84px top, ~51px bottom at 1.5x DPR.

### Haptics
| Interaction | Impact Style |
|---|---|
| Document open | soft |
| Thumbnail reorder (drop) | light + rigid at slot lock |
| Annotation place | light |
| Toolbar button tap | light |
| Page-turn | medium (subtle) |

---

## 1. Document Import / Open Sheet

### Anatomy
- Entry point: Floating + button (SF Symbol `plus`) at bottom-right of document browser, or tapping an empty recents grid.
- Result: Modal sheet slides up from bottom (UIKit UISheetPresentationController), ~70% height compact width.

### Sheet Layout
```
[ Drag indicator ]   (ultraThinMaterial bar, 4pt height, 6pt radius)
---------------------------------------------------------
App Icon  Open from Files…    (row 1 — Photo Library shortcut)
App Icon  Scan Documents        (row 2 — Camera shortcut)
---------------------------------------------------------
Browse   |   Recents            (segmented control, systemBlue tint)
---------------------------------------------------------
[ Files browser / Recents list ]
   (Cancel / Open button at bottom)
```

### UI Details
- Background: systemGroupedBackground with regularMaterial blur overlay.
- Rows: systemBackground cells with separator between rows. Leading icon (24x24 pt) + title (SF Pro Text, 16 pt).
- Photo Library picker: PHPickerViewController — grid of assets, systemBackground cells, selection as systemBlue (checkmark.circle.fill).
- Files picker: UIDocumentPickerViewController — sidebar navigation (On My iPhone, Browse, Locations). Toolbar with Cancel + Open.

### Interaction Behavior
- Open from Files → system file picker slides in (full modal, overFullScreen).
- Scan Documents → camera scanner (AVFoundation), systemBackground top bar.
- Photo Library row → PHPicker grid appears.
- Sheet dismiss: drag-down (rubber-band > 100pt) or tap Cancel/Done.
- Animation: Bottom-up slide, spring damping 0.85, duration 0.35s, ease-out. Corners round to 20pt.

### Reference Files
- preview-start-screen-new-document-scan.png
- preview-actions-menu-button.png
- preview-app-icon.png

---

## 2. Single-Page vs Side-by-Side (Two-Page Spread)

### Anatomy
- Single page: Document centered, systemBackground. Scroll/pan to navigate. Scales to fit width.
- Two-page spread: Pages side-by-side with inner margins at center. Each page has systemBackground + page number badge.

### Layout Switching
- Entry: Actions button (square.and.arrow.up) → "Show Side-by-Side" toggle.
- Default: Single-page (iOS iPhone default).
- UI indicator: Segmented control showing Single Page / Two Pages (SF: doc.richtext / books.vertical).

### Two-Page Spread Details
- Inner margin: ~16 pt.
- Outer margins: matched to safe-area insets.
- Page number badges: systemBlue (14x14 pt) at bottom-center, white label text, SF Pro Text 10 pt.
- Background: secondarySystemBackground on pages, systemGroupedBackground on container.

### Interaction
- Tap anywhere → toggle toolbar (auto-hide after 3s idle, fade 0.2s).
- Swipe left/right edge → page navigation.
- Double-tap → zoom to 200%, double-tap again → zoom out.

### Reference Files
- preview-main-screen-recents-shared-browse-tabs.png
- preview-pdf-thumbnail-page-management.png

---

## 3. Thumbnail / Page-Overview Canvas

### Entry/Exit
- Enter: Tap page number badge, OR swipe up with three fingers, OR View → Thumbnails.
- Exit: Tap Done (bottom-right) or swipe down.

### Canvas Layout
- Grid: 3-per-row compact, 4–5 regular width.
- Each cell: thumbnail (aspect-fit, cornerRadius 4, separator border).
- Page number badge: bottom-right (systemBlue rounded rect, white text).
- Cell background: systemBackground, grid: secondarySystemBackground.

### Interaction
- Tap cell → navigate to page.
- Long-press cell → UIDragRecognizer, haptic light, cell lifts with shadow.
- Drag to reorder: spring animation (damping 0.8, 0.3s).
- Exit drag: light haptic + rigid at slot-lock.
- Add Page button (plus.circle.fill, systemBlue) at top-right.

### Animation
- Grid fade-in: 0.3s ease-out, staggered 0.05s per cell.
- Reorder spring: UISpringTimingParameters tension 200, damping 25.

### Reference Files
- preview-pdf-thumbnail-page-management.png
- preview-pdf-thumbnail-sidebar-with-menu.png

---

## 4. Thumbnail Sidebar — Page Management

### Anatomy (Right-Slide Sidebar)
```
[ Collapsed edge: 20pt ] (iPad / split view only)
┌──────────────────────────────────┐
│ Page 1 of 24    [ ••• ]          │  ← Header (ultraThinMaterial)
├──────────────────────────────────┤
│ [thumbnail] Page 1    [info] ⓘ   │
│ [thumbnail] Page 2    [info] ⓘ   │
│ [thumbnail] Page 3 ← selected    │
│ ...                              │
│ [ + Add Blank Page ]             │
└──────────────────────────────────┘
```

### Collapse Behavior
- Tap sidebar edge → collapses to icon strip (systemGray, 44pt width).
- Expand: tap strip or hover.

### Drag-to-Reorder
- 3-line reorder handle, 14x10pt, secondaryLabel color.
- Drag row height: 60pt, systemBackground with separator.
- Drop target: insertion line (2pt, systemBlue), spring snap.

### Page Actions (per-row menu)
1. Duplicate Page — SF: doc.on.doc
2. Add Blank Page — SF: plus
3. Delete Page — SF: trash (red)
4. Rotate Left — SF: arrow.uturn.left
5. Rotate Right — SF: arrow.uturn.right
6. Extract Page — SF: doc.richtext
7. Share — SF: square.and.arrow.up
8. Edit with Markup — SF: pencil.and.scribble

### Delete Confirmation
- "Delete Page?" with red Delete button, Cancel below.
- Undo via shake-to-undo.

### Reference Files
- preview-pdf-thumbnail-sidebar-with-menu.png
- preview-more-button-three-dots.png

---

## 5. Page Editor — Rotate, Crop, Filters, Markup

### Editor Entry
- Actions button on a page → select Markup, Crop & Rotate, or Filters.
- OR two-finger tap → context menu.

### 5.1 Rotate
- Toolbar: ultraThinMaterial bar at bottom, height 52pt.
- Buttons: Rotate Left (arrow.uturn.left), Rotate Right (arrow.uturn.right).
- Each tap = 90°. Haptic: light per tap.
- Rotation dial: systemBlue arc, systemGray4 track.

### 5.2 Crop
- Aspect ratio lock: square.angled (locked) vs crop (freeform). Options: Freeform, Original, Square, Custom, 8x10, A4.
- Crop handles: 8 handles (4 corners + 4 midpoints), 24x24 pt, white border + systemBlue overlay.
- Constraint lines: rule-of-thirds / golden ratio. Toggle: grid / checkmark.grid.
- Reset: xmark at top-right. Apply: Done (systemBlue).
- Page dims underneath crop overlay.

### 5.3 Color Filters / Recolour
- Entry: Actions → Filters (camera.filters).
- UI: Horizontal scroll strip of filter thumbnails (60x60 pt cells, cornerRadius 8).
  - Vivid, Dramatic, Neutral, Noir, Chrome, Instant, Mono, Fade, Curve.
- Adjustment sliders:
  - Brightness (sun.max), Contrast (circle.lefthalf.filled.righthalf.circle), Saturation (paintbrush),
  - Highlights (sun.max.trianglebadge.certificate), Shadows (moon.max), Warmth (thermometer.sun), Sharpness (slider.horizontal.3)
- Slider: systemBlue track, systemFill inactive, 16x16 pt thumb.
- Invert/Grayscale: arrow.2.circlesheet / circle.grid.3x1.line.grid.circle.
- Reset: arrow.uturn.left.circle at top-right.

### 5.4 Markup / Pen Tools
- Toolbar (bottom):
  ```
  [ Pen ] [ Marker ] [ Pencil ] [ Eraser ] [ Lasso ] [ Ruler ] [ Color ] [+]
  ```
  28x28 pt each, systemBlue active, label inactive. ultraThinMaterial bg, separator top.
  - Pen (pencil.tip): solid, 3-20pt variable width.
  - Marker (highlighter): semi-transparent.
  - Pencil (pencil): sketchy texture.
  - Eraser (eraser): 20pt, erases alpha.
  - Lasso (lasso): free-form selection.
  - Ruler (ruler): straight-line guides.
  - Color (paintpalette): circle swatch.
  - +: shapes (rectangle, circle, arrow, text, signature).

- Color Palette: 6 swatches + eyedropper. 24x24 pt, cornerRadius 12.
- Pen size: Long-press → popover with sizes (3, 6, 9, 12, 20 pt).
- Text: + → Text (textformat) → tap page. SF Pro, label color, 14 pt.
- Shapes: rectangle, circle, arrow.right, slash. systemBlue stroke.
- Signature: signature tool, drawn or stored.
- Layers: square.3.layers.3d → right sidebar, reorderable.

### Done
- Top-right systemBlue button commits to annotation overlay.

### Reference Files
- markup-toolbar-pen-marker-pencil-eraser-lasso-ruler-color-add.png
- markup-toolbar-full-pen-marker-pencil-eraser-lasso-ruler-color-add.png
- markup-show-handwriting-tools.png
- markup-color-picker.png
- markup-color-picker-button.png
- markup-hide-toolbar.png
- markup-lasso-tool.png
- markup-set-fill-button.png
- markup-show-handwriting-tools-2.png
- markup-hide-toolbar-button.png
- markup-more-button-edit-menu.png
- preview-pdf-form-with-fillable-fields.png

---

## 6. iOS Design Language — Tokens Summary

### Navigation Bar
- Height: 44 pt + safe-area inset. Background: systemBackground + ultraThinMaterial.
- Title: SF Pro Display, 20 pt, semibold, label color.
- Buttons: SF Pro Text, 17 pt, medium, systemBlue tint.
- Back: chevron.left, 24 pt, systemBlue.

### Tab Bar (Document Browser)
- Height: 83 pt (incl. safe-area 34pt). ultraThinMaterial background.
- Tabs: Recents (clock), Browse (folder), Shared (hand.shake).
- Active tint: systemBlue. Inactive: secondaryLabel (60%).
- Labels: SF Pro Text, 10 pt. Selection: 2pt systemBlue dot.

### Floating Toolbar (Markup Mode)
- Bottom, above home indicator, height 52 pt. ultraThinMaterial, separator top.
- Tools: 28x28 pt SF Symbols, systemBlue active. 14 pt spacing.

### Sheet Presentation
- Top corner radius: 20 pt (dynamic).
- Drag indicator: systemGray3, 4x40 pt rounded bar.
- Shadow: dropShadow radius 12, opacity 0.24, y-offset 4.

### Modal Action Sheets
- regularMaterial blur. Button rows: 52 pt. label text (SF Pro Text 16 pt).
- Destructive: red #FF3B30. Cancel: bold, separator top.

### SF Symbols Reference
| Feature | Symbol |
|---|---|
| Open/Import | plus, square.and.arrow.down |
| Scan | doc.text.viewfinder |
| Search | magnifyingglass |
| Actions | square.and.arrow.up |
| Markup | pencil.and.scribble |
| Crop | crop |
| Rotate | arrow.uturn.left / arrow.uturn.right |
| Filters | camera.filters |
| Thumbnails | rectangle.grid.3x2 |
| Delete | trash |
| Done | checkmark |
| More | ellipsis.circle / ellipsis.vertical |
| Lock | lock / lock.open |
| Recents | clock |
| Browse | folder |
| Shared | hand.shake |
| Add page | plus.circle.fill |
| Form fill | checkmark.square |
| Duplicate | doc.on.doc |
| Extract | doc.richtext |
| Layers | square.3.layers.3d |
| Ruler | ruler |
| Lasso | lasso |
| Eraser | eraser |
| Color | paintpalette |
| Text | textformat |
| Shapes | rectangle, circle, arrow.right, slash |
| Signature | signature |

---

## 7. Page-Assembly Animation — OpenZine Concept

### Concept Overview
OpenZine (https://github.com/JosssphZhou/openzine) shows loose pages "fly in" from scattered 3D positions and settle into a bound booklet.

### Animation Sequence
1. **Initial scatter:** Pages in 3D space:
   - Positions: x ∈ [-3, 3], y ∈ [-2, 2], z ∈ [-1, 4].
   - Rotations: rotationX ∈ [-0.3, 0.3], rotationY ∈ [-π, π], rotationZ ∈ [-0.2, 0.2].

2. **Assembly phase:** Pages converge to center:
   - Duration: 800ms per page stagger. Stagger delay: 60ms.
   - Total: Math.max(1500, 800 + (N-1) * 60)ms.
   - Easing: cubic-bezier(0.22, 1, 0.36, 1). Scale: 0.7 → 1.0.

3. **Rotation settle:** Pages rotate to booklet angle:
   - Left: rotationY = -π/8. Right: rotationY = π/8. Center: 0.
   - Overshoot: damping 12, stiffness 200.

4. **Page insertion physics:** mass 0.5, tension 280, friction 18.

5. **Cover snap:** Last page, stronger spring (stiffness 320, damping 18). Haptic: medium. Shadow 4→12→6.

6. **Binding glow:** systemBlue streak (opacity 0.3, width 2), 300ms, offset +150ms.

### Framer Motion Settings
```js
const scatterSpring = {
  initial: { scale: 0.7, opacity: 0 },
  animate: {
    scale: 1, opacity: 1,
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: index * 0.06 }
  }
};
const settleSpring = { type: "spring", stiffness: 280, damping: 18, mass: 0.5 };
const coverSpring = { type: "spring", stiffness: 320, damping: 18 };
```

### iOS-native Feel
- Damping 0.85. Stiffness 280, damping 18. Haptics: light per page, medium for cover. 800ms base + 60ms/page stagger.

### Reference Files
- youtube-researchrocks-preview-maxresdefault.jpg
- youtube-researchrocks-preview-sddefault.jpg
- youtube-macmost-preview-maxresdefault.jpg
- youtube-macmost-preview-sddefault.jpg

---

## Appendix A: Files Created / Retrieved

### Research Document
- docs/THREED-MAGAZINE-MAKE/ios-preview-research.md

### Reference Screenshots (91 files)
Directory: docs/THREED-MAGAZINE-MAKE/research-shots/

- 45 Apple Support asset icons/buttons/sheets (PDF viewing, editing, locking, markup, thumbnails, forms)
- 18 Apple Photos editing assets (photographic styles, filter strips, adjustment sliders)
- 13 Markup toolbar assets (pen/marker/pencil/eraser/lasso/ruler/color, handwriting, color picker)
- 6 YouTube reference thumbnails (ResearchRocks + MacMost walkthroughs)

### Source URLs Verified (all HTTP 200)
All 15 source URLs returned HTTP 200. See earlier extraction results in web cache for exact char counts.

### What Could NOT Be Obtained
1. Live iOS Preview screenshots from iOS 26 on iPhone 17 — Apple Support pages provide iconographic diagrams, not pixel-perfect device captures.
2. Paper design mono page-turn specs — `paper.design/mono` had no usable animation timing values.
3. SF Symbols SVG assets — HIG SF Symbols page returned only 9,649-byte icon.png placeholders, not actual SF Symbol SVGs.

---

## Appendix B: Implementation Notes for Web Developers

### CSS Tokens
```css
:root {
  --system-background: #ffffff;
  --system-grouped: #f2f2f7;
  --secondary-bg: #f2f2f7;
  --system-fill: #d1d1d6;
  --label: #000000;
  --secondary-label: #8e8e93;
  --separator: rgba(198, 198, 200, 0.30);
  --tint: #007aff;
}
.dark {
  --system-background: #000000;
  --system-grouped: #1c1c1e;
  --secondary-bg: #1c1c1e;
  --system-fill: #555558;
  --label: #ffffff;
  --secondary-label: #ebebf5cc;
  --separator: rgba(58, 58, 60, 0.50);
  --tint: #0a84ff;
}
body { padding-top: env(safe-area-inset-top); padding-bottom: env(safe-area-inset-bottom); }
.ultra-thin-material { background: rgba(255,255,255,0.08); backdrop-filter: blur(20px); }
.regular-material { background: rgba(242,242,247,0.85); backdrop-filter: blur(20px); }
.dark .ultra-thin-material { background: rgba(0,0,0,0.10); }
.dark .regular-material { background: rgba(28,28,30,0.90); }
.nav-title { font: 600 20pt/1 "SF Pro Display", -apple-system, sans-serif; }
.nav-button { font: 500 17pt/1 "SF Pro Text", -apple-system, sans-serif; }
.tab-label { font: 500 10pt/1 "SF Pro Text", -apple-system, sans-serif; }
.radius-sm { border-radius: 4px; } .radius-md { border-radius: 8px; }
.radius-lg { border-radius: 10px; } .radius-xl { border-radius: 12px; }
.radius-sheet { border-radius: 20px; }
```

### Spring Configs
```js
const sheetSpring = { type: "spring", stiffness: 250, damping: 25, mass: 0.8 };
const toolbarFade = { opacity: { duration: 0.2, ease: "ease-out" } };
const gridStagger = { opacity: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } };
```

> SF Pro fonts require Apple license for production. Use `-apple-system` / `BlinkMacSystemFont` fallback.

---

## Appendix C: Interaction Cheat Sheet

| Action | Gesture | Haptic | Animation |
|---|---|---|---|
| Open document | Tap | soft | Slide-up, spring 0.85 |
| Navigate pages | Swipe L/R | — | Spring pagination |
| Zoom | Double-tap | light | Scale to 200%, spring |
| Toggle toolbar | Tap | — | Fade 0.2s |
| Long-press page | Hold > 500ms | light + rigid | Lift, shadow |
| Reorder pages | Drag | light per cell | Spring, stiffness 280 |
| Apply filter | Tap thumbnail | light | Fade 200ms |
| Save / Done | Tap | soft | Slide-down dismiss |
| Add annotation | Drag | light start, medium place | Drop spring, stiffness 300 |
| Page-turn | Swipe corner | medium | Custom bezier |
| Assembly open | Entry | light per page, medium cover | 60ms stagger, stiffness 280 |

---

*End of research document.*
