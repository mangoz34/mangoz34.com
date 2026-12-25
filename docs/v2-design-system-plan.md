# Mango UI implementation plan

Updated 2026-12-25 · Follow the [site roadmap](v2-refactor-plan.md) and [Photo Map P0 plan](photo-map-preview-plan.md) before starting new Mango UI refactors. Start with [the live foundations](design-system.md). The pre-sync experiment remains available at [005821e](https://github.com/mangoz34/mangoz34.com/tree/005821e).

## Working rules

1. Capture reference screenshots for Home, Photography, Journal, Projects, and About at 375, 768, and 1440 px across light, dark, system mode, and reduced motion using isolated preview data.
2. Extract repeated values from `src/app/globals.css` in small changes. Preserve theme selectors, font metrics, gutters, and grid breakpoints. Compare before/after evidence for affected pages.
3. Verify album buttons, theme control, Photo Map controls, and lightbox with Tab, Enter, Escape, and arrow keys where applicable. Verify focus returns to the triggering control and keep native semantics.
4. Reuse components only once the same behavior appears in multiple real contexts. Keep owner controls (`sites-worker/admin/`) separate from public UI and keep `/design/` excluded from the production Worker export.
5. Preserve confirmed Photo Map cluster behavior (primary cluster title during preview cycling, `2.2×`/`4.5×` tiers, 200 km overview merge).

## Completed foundations & primitives (already in codebase)

- [x] Shared foundations tokens and layout rules (`src/app/globals.css`, `docs/design-system.md`).
- [x] Development-only `/design/` workbench organized into Foundations, Components, and Patterns (excluded from built Worker, returns 404).
- [x] Live theme contrast readout and accessible panel Tabs prototype in `/design/` (kept out of public routes).
- [x] Shared primitives in `src/components/ui/`: `SegmentedControl`, `PageIntro`, `Reveal`, and `SectionHead` (already adopted across `/projects/`, `PhotographyGallery`, `AlbumShelf`, `OshikatsuGallery`, `AlbumView`, and `/design/`).

## Remaining Mango UI work (after P0 sign-off)

- [ ] Inventory remaining duplicated component patterns and shared styles across Photography, Journal, Projects, and About before extracting new primitives.
- [ ] If a real feature needs contextual help, compare a native disclosure against a tooltip/popover in `/design/` before introducing another primitive.
- [ ] Check candidate Tabs and promoted components with keyboard, physical touch, and assistive technology before adopting them on public routes.
- [x] Exercise populated galleries, recovery focus, theme persistence and synthetic touch in Chromium against the static export. Continue checking physical touch separately.

## Integration history

- [PR #8](https://github.com/mangoz34/mangoz34.com/pull/8) introduced GalleryLayoutSwitch across both galleries, standalone albums and the lab.
- [PR #9](https://github.com/mangoz34/mangoz34.com/pull/9) shared native action behavior, gallery status and empty states.
- [PR #10](https://github.com/mangoz34/mangoz34.com/pull/10) brings the v2 interaction safeguards and counted labels to the integration branch, restores explicit switch variants, and adds retry and browser coverage. See the [current contracts](design-system.md#shared-controls-and-verification) and [verification log](development-status.md).

Keep follow-up work on feature branches based on `plan/personal-site-next`. Preserve photo URL handling, shuffle, album retirement fallback and the confirmed map behavior when consulting `refactor/v2`.
