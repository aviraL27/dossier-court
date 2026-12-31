# Design System: Dossier Court

## 1. Visual Theme & Atmosphere
Dossier Court is a daylight classical tribunal — warm, composed, and authoritative, like reading an illustrated legal monograph inside a sunlit marble reading room.
- **Density:** Gallery Airy (4/10) — generous vertical rhythm, hairline dividers, and calm negative space around dense evidentiary tables.
- **Variance:** Offset Asymmetric (7/10) — split-frame hero, alternating 2-column editorial bands, zero generic 3-equal-card rows.
- **Motion:** Fluid & Restrained (6/10) — `Lenis` smooth scrolling, hairline scroll progress, subtle pointer-reactive 3D astrolabe accent, and gentle hover elevation respecting `prefers-reduced-motion`.

## 2. Color Palette & Roles (Light Mode Primary)
Single warm neutral temperature throughout with **one** restrained antique gold accent (saturation < 60% for WCAG AA readability on light paper). No pure `#000000` or pure `#FFFFFF` backgrounds.

- **Alabaster Parchment** (`#F6F2E9`) — Primary page canvas.
- **Warm Marble Surface** (`#FBF9F4`) — Elevated intake panel, report sheets, and editorial wells.
- **Recessed Paper Well** (`#EFE9DC`) — Textareas, monospace code chips, quote blocks, and trace table headers.
- **Obsidian Ink** (`#171411`) — Primary headlines, verdicts, and body emphasis.
- **Charcoal Umber** (`#433C33`) — Secondary body prose and brief bullets.
- **Muted Stone** (`#665E52`) — Labels, captions, table headers, and metadata (> 5.2:1 contrast on `#F6F2E9`).
- **Whisper Hairline** (`rgba(23, 20, 17, 0.13)`) — Structural 1px borders and dividers.
- **Strong Hairline** (`rgba(23, 20, 17, 0.28)`) — Active/hover edges and frame outlines.
- **Antique Burnished Gold** (`#9A7029`) — Single primary accent for primary CTAs, focus rings, Roman numeral markers, and scroll indicator.
- **Antique Gold Hover** (`#815C1E`) — Hover/active fill for primary actions.
- **Gold Tint Wash** (`rgba(154, 112, 41, 0.10)`) — Subtle emblem and active highlight fill.

### Semantic Verdict & Status Seals (Restrained Editorial Print Inks)
- **Vermilion Seal** (`#A82E26` / wash `rgba(168, 46, 38, 0.08)`) — `HIGH RISK`, `PROSECUTION`, `INJECTED_429`, `CIRCUIT_OPEN`.
- **Ochre Wax** (`#9A5B14` / wash `rgba(154, 91, 20, 0.09)`) — `SUSPICIOUS`, `UNVERIFIED`, `DEGRADED`, `404`, `401`.
- **Verdigris Jade** (`#1F6B4E` / wash `rgba(31, 107, 78, 0.08)`) — `LIKELY LEGITIMATE`, `DEFENSE`, `200 OK`.
- **Slate Steel** (`#2F5A73` / wash `rgba(47, 90, 115, 0.08)`) — Dynamic route discovery and `tavily -> exa` failover badges.

## 3. Typography Rules
Distinctive modern pairing with zero generic defaults:
- **Display:** `Fraunces` (weights `400`, `500`, `600`) — Optical editorial serif for `h1`–`h2` headlines, Verdict titles, and Roman numeral markers. Track tight (`-0.025em`), controlled scale (`clamp(2.5rem, 5.2vw, 4.5rem)`), `text-wrap: balance`.
- **Body & UI:** `Outfit` (weights `400`, `500`, `600`) — Clean geometric sans for navigation, forms, labels, briefs, and descriptions. Relaxed leading (`1.6`), prose capped at `65ch`, `text-wrap: pretty`.
- **Mono & Telemetry:** `JetBrains Mono` (weights `400`, `500`, `600`) — `font-variant-numeric: tabular-nums` on every risk score, percentage, multiple, route ID, attempt number, and latency `ms`.
- **Banned Fonts:** `Inter`, `Times New Roman`, `Georgia`, `Garamond`, `Palatino`.

## 4. Component Stylings
- **Header:** Sticky parchment glass bar (`rgba(246, 242, 233, 0.88)` + `backdrop-blur-md`) with 1px bottom hairline. Contains brand mark, 3 anchor links (`Trial Desk`, `Chambers`, `Reliability`), and one compact `Open Trial Desk` link. No status indicator pills or clutter.
- **Buttons:** Sharp editorial corners (`rounded-md`), flat fill with zero outer glow, subtle `active:translate-y-px` tactile press. Solid Antique Gold (`#9A7029`) with warm ivory ink (`#FBF9F4`) for the primary CTA; hairline outline for fixture quick-load buttons. Minimum `44px` tap target on primary controls.
- **Cards & Containers:** Minimal single-layer bordered panels (`#FBF9F4`, 1px Whisper Hairline, soft warm ink shadow only where elevation matters). Avoid nested card-inside-card boxes; separate internal sections with border-top hairlines and whitespace.
- **Inputs & Forms:** Clear label above textarea/select, recessed paper fill (`#EFE9DC`), hairline border, Antique Gold focus ring. No floating labels.
- **Imagery & Atmospheric Filters:** Bespoke classical sculpture (`themis-hero.jpg`) and temple columns (`agora-relief.jpg`) framed inside crisp architectural plates with warm sepia/contrast print grading. Fixed, subtle low-opacity paper-grain SVG noise overlay (`pointer-events: none`) across the canvas.
- **Loaders:** Clean inline status bar with subtle pulse — no oversized generic spinners.
- **Error & Notice Banners:** Distinct inline alert (`role="alert"` in Vermilion wash) vs copy confirmation (`role="status"` in Verdigris wash), surfacing real API `{ error }` messages.

## 5. Layout Principles
- **Containment:** Centered `max-w-6xl` (`1152px`) container with generous horizontal padding (`px-4 sm:px-6 lg:px-8`).
- **Hero Section:** Asymmetric 12-column split (7 cols left-aligned display headline, concise lead, single primary CTA; 5 cols framed classical Themis plate with subtle corner caption). Zero text overlapping the artwork.
- **No 3-Equal-Card Feature Row:** Use a 2×2 chamber grid (`I`–`IV`) and asymmetric 5/7 reliability split.
- **Responsive Collapse:** Strict single-column collapse below `768px`, horizontal table overflow contained inside `overflow-x-auto`, zero page-level horizontal scroll.
- **Full-Height Sections:** Never use `h-screen`; use natural content padding or `min-h-[100dvh]` if full-viewport height is needed.

## 6. Motion & Interaction
- **Smooth Scroll:** `Lenis` managed RAF loop with `autoRaf: false`, preventing hijacking inside `<textarea>`, `<select>`, and `<input>`.
- **Scroll Progress:** Thin `2px` Antique Gold hairline pinned beneath the sticky header driven by `transform: scaleX(...)`.
- **3D Depth:** Pointer-reactive `CourtroomScene` astrolabe sculpture and subtle GPU-composited `TiltCard` perspective (`<= 4deg`) on Chamber cards and Role Lanes.
- **Reduced Motion:** Full compliance with `@media (prefers-reduced-motion: reduce)` across CSS, `Lenis`, `CourtroomScene`, and `TiltCard`.

## 7. Anti-Patterns (Banned)
- No dark neon gradients, purple/indigo/cyan AI palettes, or glowing outer shadows.
- No pure `#000000` or pure `#FFFFFF` surface floods.
- No `Inter`, `Times New Roman`, `Georgia`, `Garamond`, or `Palatino`.
- No overlapping text over busy imagery, no filler copy ("Scroll to explore", bouncing arrows).
- No emojis in UI chrome, no fabricated metrics/SLAs, no `LABEL // YEAR` clichés.
- No AI copywriting buzzwords ("Elevate", "Seamless", "Unleash", "Next-Gen").
- No header connection-status pill clutter (`Produck Connected` pill removed by user request).
- No collapsed raw `<details><pre>JSON</pre></details>` hiding core trial evidence.
