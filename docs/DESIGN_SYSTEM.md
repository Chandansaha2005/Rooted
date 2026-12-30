# Design system

## Art direction
Premium independent iOS utility aesthetic; sculptural matte clay/ceramic botanical worlds, studio lighting, intentional negative space, tactile animation. Original design inspired by Not Boring, not copied. The tree dominates the screen, UI supports it.

## Tokens
- Ivory #F5F3E9; Forest #426044; Sage #A8BC83; Sand #DDBB83; Ink #26352B.
- Money: warm gold/sage; Developer: indigo/violet; Study: blush/ivory; Health: green/earth; Custom: harmonious selected palette.
- Typography (`src/styles/fonts.css`):
  - Primary display (`--font-display`): `GATUR Black` (weight `900`, normal), loaded locally from `font/Gatur-Black.woff2` (18.6 KB, primary) with `font/Gatur-Black.woff` (26.0 KB, legacy fallback). `Gatur-Black.ttf` (59.6 KB) and `Gatur-Black.eot` (59.8 KB) remain in `font/` unreferenced. Fallback stack: `"Archivo Black", "Arial Black", system-ui, sans-serif`.
  - Secondary UI (`--font-ui`): `Inter`, fallback `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Bundle locally (e.g., `@fontsource/inter` or verified WOFF2) during P1 scaffolding; not yet installed.
  - Font license gate: Embedded metadata for `Gatur-Black.ttf` reports Designer `Tatiana Yunina`, `Version 1.000 | web-otf`, `OS/2 weightClass 900`, `fsType 0x0`, and `Copyright missing` with no License/URL field; no EULA/license file exists in `font/`. Public listings (MyFonts, publisher Mira) indicate Gatur is a commercial font requiring a Webfont license for public `@font-face` embedding. Confirm a valid Webfont license before public deployment to Embarko, or switch `--font-display` to an open-licensed fallback (`Archivo Black`, OFL).
- Proposed spacing scale: 4, 8, 12, 16, 24, 32, 48 px. Large headings, tabular numeric values, compact labels, minimal copy. Use strong contrast and consistent alignment.

## Main view
Minimal brand/header; category/name; oversized metric; dominant 3D canvas; small stage/progress; one or two primary actions; forest/history navigation. Use bottom sheets for logging. Avoid generic cards, gradients, glassmorphism, pill overload, random icons, stock illustrations, fake charts and decorative badges. Lucide sparingly.

## Interaction
Drag to rotate, pinch/wheel zoom, tap tree/animal to react, smooth camera framing, water/particles on activity, milestone transformation. Explicit navigation and accessible alternatives; avoid swipe conflicts with canvas. Optional audio, reduced motion, supported haptics only.

## Responsive
Design portrait mobile first at 320, 360, 375, 390, 414, 430 px; tablet 768; desktop 1024/1440. Safe areas, dynamic viewport height, keyboard-safe forms, no horizontal overflow, comfortable touch targets (aim 44px). Desktop uses intentional larger scene and side controls, not stretched phone UI. Handle landscape gracefully.

## Quality gate
Inspect actual screenshots on mobile and desktop. Check typography, contrast, spacing, hierarchy, scene framing, overflow, focus and empty/error states. No claim of visual verification without inspection.
