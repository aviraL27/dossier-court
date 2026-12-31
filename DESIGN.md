# Design System: Dossier Court

## 1. Visual Theme & Atmosphere
Dossier Court is a crisp **light-blue and white**, pixelated **Minecraft-inspired** verification workbench modeled on the clean precision-frame aesthetic of `andreas.vision`.
- **Density:** Balanced Technical Grid (5/10) — airy whitespace around sharp, high-contrast voxel cards and evidentiary tables.
- **Variance:** Offset Asymmetric (7/10) — split hero with an inline live-preview chamber frame on the right; 2×2 chamber grid below.
- **Motion:** Tactile & Crisp (5/10) — `Lenis` smooth scrolling, pixel-step top progress bar, gentle pixel-bob emblem animation, and chunky physical button press (`translate(2px, 2px)` shrinking the hard offset shadow).

## 2. Color Palette & Roles (Light Blue & White)
Zero raster images, zero dark obsidian/gold, zero purple/neon slop.

- **Ice Blue Canvas** (`#F0F7FF`) — Primary background with subtle `24px × 24px` sky-blue pixel grid.
- **Recessed Sky Well** (`#E1EFFD`) — Inputs, monospace code chips, table headers.
- **Pure White Surface** (`#FFFFFF`) — Primary voxel cards and report sheets.
- **Elevated Sky White** (`#F6FAFF`) — Subtle hover tint on list rows and buttons.
- **Sky Border** (`#93C5FD`) — Crisp `2px` secondary voxel borders and offset shadows.
- **Cobalt Strong Border** (`#1D4ED8`) — Primary hover/active border and accent shadow.
- **Navy Slate Ink** (`#0F172A`) — High-contrast primary ink and hard pixel frame outlines.
- **Body Slate** (`#334155`) — Secondary copy and brief items.
- **Muted Slate** (`#475569`) — Captions, metadata, labels.
- **Electric Cobalt Accent** (`#2563EB`) — Primary CTA fill, progress bar, focus ring.
- **Bright Sky Highlight** (`#38BDF8`) — Top bevel edge on Minecraft-style buttons and pixel emblem highlights.
- **Cobalt Hover** (`#1D4ED8`) — Hover/active fill for primary CTA.

### Semantic Verdict & Status Seals
- **Risk Red** (`#DC2626` / wash `rgba(220, 38, 38, 0.09)`) — `HIGH RISK`, `PROSECUTION`, `INJECTED_429`, `CIRCUIT_OPEN`.
- **Warning Amber** (`#D97706` / wash `rgba(217, 119, 6, 0.10)`) — `SUSPICIOUS`, `UNVERIFIED`, `404`, `401`.
- **Safe Emerald** (`#059669` / wash `rgba(5, 150, 105, 0.09)`) — `LIKELY LEGITIMATE`, `DEFENSE`, `200 OK`.
- **Failover Sky** (`#0284C7` / wash `rgba(2, 132, 199, 0.09)`) — Dynamic route discovery and `tavily -> exa` failover.
- **Degraded Orange** (`#EA580C` / wash `rgba(234, 88, 12, 0.10)`) — `DEGRADED` exhibit state.

## 3. Typography Rules
- **Display & Body:** `Space Grotesk` (`500`, `600`, `700`) — Bold modern geometric grotesque for hero headlines, section titles, and readable prose.
- **Pixel Accents:** `Silkscreen` (`400`, `700`) — Minecraft-style pixel font for brand mark, eyebrow tags, buttons, status pills, and Roman chamber numerals (`I`–`IV`).
- **Mono & Telemetry:** `JetBrains Mono` (`400`, `500`, `600`) with `tabular-nums` for scores, percentages, multiples, route IDs, and latency `ms`.

## 4. Component Stylings
- **Pixel Voxel Cards (`.pixel-card`):** Square `0px` corners, `2px solid #0F172A` border, hard offset drop shadow (`4px 4px 0 #60A5FA`), white fill.
- **Secondary Blue Cards (`.pixel-card-blue`):** Square `0px` corners, `2px solid #1D4ED8` border, hard offset shadow (`4px 4px 0 #93C5FD`).
- **Chunky Bevel Buttons (`.pixel-btn`):** Minecraft-style top white bevel, bottom dark bevel, `3px 3px 0 #0F172A` shadow; physically presses down `translate(2px, 2px)` on `:active`.
- **Segmented Progress Bars (`.pixel-bar`):** Discrete blocky progress segments for Risk Score and Quant Reality Check comparisons.
- **Visual Assets:** Inline `shape-rendering="crispEdges"` pixel-art SVGs only (`PixelMark`, `PixelScalesIcon`, `PixelBadgeIcon`). Zero raster photographs.
