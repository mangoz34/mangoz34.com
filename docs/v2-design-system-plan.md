# Mango UI implementation plan

Updated 2026-12-25 · [Site roadmap](v2-refactor-plan.md) · [Current UI contracts](design-system.md) · [Photo Map decisions](photo-map-preview-plan.md)

Phase 1 is complete. Continue with [Photography](v2-refactor-plan.md#phase-2-photography). Follow the Astryx layering used by Mango UI. Foundations define tokens, components own native behavior, and feature patterns own data, URLs and selection.

## Working rules

1. Capture reference screenshots for Home, Photography, Journal, Projects, and About at 375, 768, and 1440 px across light, dark, system mode, and reduced motion using isolated preview data.
2. Extract repeated values from `src/app/globals.css` in small changes. Preserve theme selectors, font metrics, gutters, and grid breakpoints. Compare before/after evidence for affected pages.
3. Verify album buttons, theme control, Photo Map controls, and lightbox with Tab, Enter, Escape, and arrow keys where applicable. Verify focus returns to the triggering control and keep native semantics.
4. Reuse components only once the same behavior appears in multiple real contexts. Keep owner controls (`sites-worker/admin/`) separate from public UI and keep `/design/` excluded from the production Worker export.
5. Preserve confirmed Photo Map cluster behavior (primary cluster title during preview cycling, `2.2×`/`4.5×` tiers, 200 km overview merge).

## Completed foundations & primitives (already in codebase)

- [x] Shared tokens, typography, layout and motion in `src/styles/`, loaded by `src/app/globals.css`.
- [x] Development-only `/design/` workbench organized into Foundations, Components, and Patterns (excluded from built Worker, returns 404).
- [x] Live theme contrast readout and accessible panel Tabs prototype in `/design/` (kept out of public routes).
- [x] Shared primitives in `src/components/ui/` include `SegmentedControl`, `PageIntro`, `Reveal`, and `SectionHead` (already adopted across `/projects/`, `PhotographyGallery`, `AlbumShelf`, `OshikatsuGallery`, `AlbumView`, and `/design/`).
- [x] Native actions, `CountedLabel`, `EmptyState`, named switch variants and `useRetry` for the album shelf, album detail and show list. [Current behavior](design-system.md#shared-controls-and-verification) is the comparison point.
- [x] [Chromium interaction tests](../scripts/mango-ui-browser.py) cover populated galleries, retry focus, themes, RTL dragging and synthetic touch. Run [screenshot comparisons](../README.md#visual-regression) separately. Physical touch remains open.

## Implementation order

The first five branches complete [Phase 1](v2-refactor-plan.md#phase-1-mango-ui). The sixth starts Phase 2. Branch from the latest `origin/plan/personal-site-next` and target that integration branch. Keep each diff reviewable and record the tested commit and any skips in the [verification log](development-status.md).

| PR | Branch | Review outcome |
| --- | --- | --- |
| [#13](https://github.com/mangoz34/mangoz34.com/pull/13) | `refactor/mango-feedback` | Photo and album copy actions agree. Flight retry retains focus. |
| [#14](https://github.com/mangoz34/mangoz34.com/pull/14) | `refactor/mango-forms` | Native fields meet the same requirements wherever they recur. |
| [#15](https://github.com/mangoz34/mangoz34.com/pull/15) | `refactor/mango-typography` | Shared type and spacing rules preserve the current layouts. |
| [#16](https://github.com/mangoz34/mangoz34.com/pull/16) | `feat/mango-design-lab` | Every changed interaction is reproducible with isolated fixtures. |
| [#17](https://github.com/mangoz34/mangoz34.com/pull/17) | `test/mango-visual-regression` | Reviewers can identify visual changes alongside interaction failures. |
| Local candidate | `feat/photo-sharing` | [Photography](v2-refactor-plan.md#phase-2-photography) uses the verified URLs to serve public preview metadata. |

## 1. Copy and retry feedback

- [x] Compare [photo copy](../src/components/photography/CopyLink.tsx) with [album copy](../src/app/album/AlbumView.tsx). Both use [CopyAction](../src/components/ui/CopyAction.tsx) for clipboard state, success timing and failure behavior. Keep the icon and text actions distinct and URL construction in [galleryNavigation](../src/components/photography/galleryNavigation.ts).
- [x] Exercise successful copy, unavailable or denied clipboard, fast repeated activation and a delayed result after switching photos. Verify a selectable fallback, a single status announcement and no stale result. Check the clean public URL, album context, concert collection and Escape recovery.
- [x] In [FlightLog](../src/components/globe/FlightLog.tsx), keep Try again mounted using the [shared retry behavior](../src/components/ui/useRetry.tsx). The feature keeps its requests, cancellation, visibility refresh, airport filter and flight selection. Avoid duplicate announcements from nested status regions.
- [x] Test loading, confirmed empty, first failure, a slow retry, repeated failure and recovery. One activation starts one retry. Keep the busy button mounted, retain focus after failure and restore focus only if the visitor stayed on Retry. A background refresh must never steal focus. Cover the race between refresh and manual retry.
- [x] Extend [feedback tests](../scripts/gallery-feedback.test.mjs), [navigation tests](../scripts/gallery-navigation.test.mjs) and the browser script. Retain existing gallery results and selection during feed recovery. Avoid a new generic data-fetching layer.

## 2. Native form controls

- [x] Inventory real uses first. The public site has one airport select and one read-only field implementation shared by both copy actions. Reuse field tokens and native input/select elements. Introduce a shared Input or Select only when independent callers need the same behavior.
- [x] Check labels, long airport names, focus rings, keyboard selection, copy fallback selection, touch targets, disabled states and errors where applicable. Ensure a narrow viewport fits without scrolling sideways. Keep the owner editor separate. If no reusable behavior remains, record the finding and skip the wrapper.

## 3. Typography and CSS

- [x] Inventory heading, caption, metadata and date styles across Photography, Journal, Projects and About. Compare existing `PageIntro`, `SectionHead` and `CountedLabel` call sites before proposing another component.
- [x] Move repeated values from [globals.css](../src/app/globals.css) into [tokens](../src/styles/tokens.css) and [typography](../src/styles/typography.css) one group at a time. Leave unique layout decisions in the feature. Preserve font metrics, heading hierarchy, theme precedence and lightbox sizing.
- [x] Compare long Japanese artist names, missing camera metadata, long titles, dates and contact-sheet year breaks. Check the gallery around 420, 650 and 800 px as well as the standard widths.

## 4. Design lab

- [x] Extend [the existing lab](../src/app/design/) with real controls and synthetic fixtures for delayed copy, denied clipboard, retry, empty results, long values and missing metadata. Describe when to use each control and which state belongs to the feature.
- [x] Preserve gallery selection when switching feedback states. Verify the release excludes `/design/` and the packaged Worker returns 404 for it. Exercise the lab separately from browser tests of the built export.
Keep Tabs in the lab until a real panel use case is verified with keyboard, physical touch and assistive technology. For optional help, try native disclosure first and compare a popover only when needed.

## 5. Visual regression

- [x] Build on the existing Playwright setup. Fix fonts, time, synthetic records, image dimensions and motion before capturing the public pages in the working rules. Keep the behavior assertions and ignore only known dynamic areas.
- [x] Start with a reviewed baseline and a comparison in the same browser environment. Run twice to check stability. Introduce a temporary spacing change locally to confirm the comparison detects it, then revert that change. Review expected, actual and difference images before updating a baseline.
- [x] Keep screenshots free of production records. Distinguish simulated touch from the [physical device and hosted checks](v2-refactor-plan.md#phase-5-release-readiness). Use the [project verification steps](../AGENTS.md#verify-and-hand-off) for each PR.

## Integration history

- [PR #8](https://github.com/mangoz34/mangoz34.com/pull/8) introduced GalleryLayoutSwitch across both galleries, standalone albums and the lab.
- [PR #9](https://github.com/mangoz34/mangoz34.com/pull/9) shared native action behavior, gallery status and empty states.
- [PR #10](https://github.com/mangoz34/mangoz34.com/pull/10) brings the v2 interaction safeguards and counted labels to the integration branch, restores explicit switch variants, and adds retry and browser coverage. See the [current contracts](design-system.md#shared-controls-and-verification) and [verification log](development-status.md).

Keep follow-up work on feature branches based on `plan/personal-site-next`. Preserve photo URL handling, shuffle, album retirement fallback and the confirmed map behavior when consulting `refactor/v2`.
