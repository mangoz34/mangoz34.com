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
- [ ] Maintain repeatable browser coverage for populated gallery fixtures, focus restoration, theme persistence, and touch alongside the isolated Worker tests.

## Mango UI · Gallery layout and shared controls

After branch P0, use a separate PR from `refactor/mango-gallery-controls` to `plan/personal-site-next`.

1. PhotographyGallery, AlbumView, OshikatsuGallery and the preview gallery repeat the same two options. Share one controlled GalleryLayoutSwitch that uses ModeSwitch. Preserve callbacks, layout state, keyboard, pointer capture, history and conditional visibility. Keep the lightbox Details/Photo options independent.
2. Consolidate the shared theme and mode switch dimensions, focus and motion values using Mango UI foundations. Keep existing sizes, contrast, theme-specific colors, animation timing, reduced motion and breakpoints. Avoid changing the public design. Document the pattern and actual consumers.
3. Add repeatable coverage of both choices, callbacks, keyboard and drag/cancel behavior without installing dependencies. Ensure the checks run in the release gate. Keep the development workbench out of the production export.
4. Run typecheck, lint and verify:release. Record evidence and limitations in development-status.md. Use only the workspace preview procedure for any browser checks. No changes to map, schema, release workflows, dependencies, main or hosting.
