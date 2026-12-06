# Mango UI — Design System Refactor Plan

Status: proposed next implementation phase; documentation only. Read the current branch before editing. This plan supersedes conflicting design-system and sequencing proposals in the earlier v2 plan and handoff, while retaining the owner's confirmed visual direction.

## Objective
Build a small, maintainable, agent-friendly design system inside mangoz34.com, inspired by [Astryx](https://github.com/meta/astryx)'s Foundations / Components / Patterns architecture. Do not fork Astryx, create a separate library repository, or install Astryx as part of this phase. Retain Next.js, React, TypeScript, existing CSS/Tailwind and icons until a concrete need justifies change. Preserve existing behavior and visual identity; this is not a redesign.

## Confirmed product direction
- Personal website first, professional portfolio second. Coding and Photography are equally important.
- Minimal Editorial, open layouts, typography and whitespace instead of card-heavy interfaces.
- Home: introduction, alternating Coding/Photography sections, Photo Map, About link. No experience list on Home.
- Coding: projects first, experience, technical interests, tools. About: personal journey, interests, education and contact.
- Photography: Masonry default, Contact Sheet alternative, album/tag/place filters, shared accessible lightbox; map deep-links to location filters.
- Light/dark/system with system default and persistent preference; preserve three-position control.
- Subtle hover and viewport reveal, reduced-motion support. No writing/CMS/backend or new content requirement now.

## Baseline audit (P0)
- Inspect latest branch and local changes; do not overwrite another agent's work.
- Inspect package scripts, current CSS, UI, gallery, map and reveal implementations. Source history shows these features exist, not that they pass tests.
- Run npm ci, npm run build, npx tsc --noEmit, and lint (inspect script; current next lint may need replacement with ESLint CLI). Record failures before refactoring.
- Capture desktop and mobile screenshots in light and dark themes. Check keyboard, no JS fallback, theme flash, existing photo filters and lightbox with explicit development fixtures, empty gallery, map links.
- Do not conflate bug fixes or dependency upgrades with visual refactor. Report failures honestly.

## Phase 1 — Foundations (P0)
Extract existing values without changing computed appearance. Use semantic CSS custom properties, not hardcoded colors in components.
- src/styles/tokens.css: background, surface, text, muted, border, accent, focus, interactive states; retain theme-specific contrast. Current known light values #FAFAF9/#FFFFFF/#18181B/#62626B/#E4E4E7/#A65308; dark #111113/#1C1C1F/#F4F4F5/#A1A1AA/#27272A/#FBBF24. Verify live code before migration.
- typography.css: Geist/Geist Mono, fluid heading scale, body/caption/eyebrow, readable measure.
- layout.css: existing 1000px shell, responsive gutters, spacing scale (4,8,12,16,24,32,48,64px as candidates), section rhythm, editorial grids.
- motion.css: shared duration/easing, focus-visible, hover, reveal, reduced motion. Preserve actual existing timing unless deliberate change is approved.
- Keep globals.css as entrypoint. Avoid changing cascade order or duplicating Tailwind reset. Define radius tokens for photos, controls, dialogs; no new decorative shadows or cards.
- Validate appearance against baseline before extracting components.

## Phase 2 — Components (P1)
Inventory existing primitives; reuse before creating. Extract only where repeated or accessibility benefits justify it. Prefer semantic HTML and typed, composable React APIs. Server components by default; client only for interactivity.
- Section / SectionHeading, Eyebrow, TextLink / ArrowLink: shared editorial hierarchy.
- Button and IconButton: consistent focus, disabled and accessible labels.
- SegmentedControl: reusable for gallery; evaluate theme control separately to preserve sliding indicator.
- Filter controls / Tabs: use pressed buttons for filters; actual tabs only for tabpanels with correct keyboard behavior.
- Dialog / Lightbox: native dialog or proven implementation, Escape, focus restoration, keyboard arrows, mobile layout; keep existing behavior.
- Tooltip / Popover: optional for map/EXIF, accessible keyboard and touch fallback; never rely on hover alone.
- PhotoFrame and Reveal: preserve natural aspect ratios, loading behavior, no layout shifts and reduced motion.
Avoid creating speculative abstractions. No full component library dependency by default.

## Phase 3 — Patterns and preview (P1)
Create a developer-only /design route showing real reusable components, tokens, typography, spacing, interaction states, gallery layouts, empty states, photo frame and sample editorial sections. Use clearly labeled local fixtures, not fake owner photographs or accomplishments.
- Exclude from production navigation and sitemap; prefer dev-only route returning notFound in production (or an explicitly approved preview deployment). noindex is not access control.
- Test light/dark/system and keyboard; reuse actual primitives rather than parallel mock CSS.
- Document component API, variants, when to use/avoid, accessibility and examples in docs/design-system.md.
- Migrate one pattern at a time: home, coding, photography, about. Compare screenshots and behavior after each migration.

## Phase 4 — Functional polish (P2)
- Refine Gallery controls, filter empty states, responsive masonry and contact sheet; preserve lightbox index/focus.
- Photo Map: replace schematic continents with licensed geographic data and consistent projection; document attribution, test marker placement; add keyboard-accessible city list, optional preview and clustering if needed. City-level public coordinates only, no private EXIF GPS. Map shows places with actual photos only.
- Check photo metadata schema (id, src, dimensions, alt, albumId, placeId, tags, takenAt, optional EXIF); consider offline import/tagging tool later. Actual photo content is deferred.
- About and Coding detail content deferred until owner supplies/approves it.
- Optional page transitions only if subtle and accessible. Avoid custom cursor/parallax by default.

## Phase 5 — Validation and handoff (P0 release gate)
- Build, typecheck, lint, responsive/keyboard/reduced-motion checks; verify direct links and theme persistence, map/filter integration, lightbox, empty states and browser console.
- Add minimal CI checks if absent; do not claim test success without running them.
- Update docs/design-system.md and a short docs/development-status.md with verified commands/results, current task, remaining issues and next step; retain historical handoff.
- Small focused commits on refactor/v2; no main merge/deploy without owner approval.

## Astryx evaluation (optional, separate experiment)
Reference API conventions, theme tokens, composition, interaction guidance, Storybook and agent docs. If a complex component warrants adoption, compare existing implementation with Astryx in an isolated branch, check React/Next/Tailwind integration, CSS reset/provider conflicts, bundle impact, beta stability and accessibility. Obtain approval before adding dependency. Preserve MIT notices for copied source. Do not run init blindly over existing AGENTS.md. No fork required.

## Acceptance criteria
Same recognizable personal editorial design; no regression in routes, gallery, theme, map or accessibility; reusable primitives replace actual duplication; /design shows production components in development; agents share one root AGENTS.md and current docs; actual content remains deferred. All known blockers and unverified checks explicitly recorded.
