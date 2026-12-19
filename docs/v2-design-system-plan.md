# Mango UI implementation plan

Follow the [site roadmap](v2-refactor-plan.md) for release priorities. Start with [the live foundations](design-system.md). The pre-sync experiment is available at [005821e](https://github.com/mangoz34/mangoz34.com/tree/005821e).

1. Capture reference screenshots for Home, Photography, Coding and About at 375, 768 and 1440px. Include both color schemes, system preference changes and reduced motion. Use preview data for empty, single and multiple photos.
2. Extract repeated values from globals.css in small changes. Preserve theme selectors, font metrics, gutters and grid breakpoints. Compare screenshots after each change and explain any visible difference.
3. Test album buttons, theme control and the lightbox with Tab, Enter, Escape and arrow keys where applicable. Verify focus returns to the selected thumbnail. Keep native controls and visible focus.
4. Reuse components once the same behavior appears in multiple places. Keep owner controls separate from public UI. Verify the production export excludes /design/.

Each change should pass CI and include before/after evidence for affected pages. Treat map and gallery-mode experiments as separate product decisions.

## Astryx-inspired pilot · review branch

The pilot implements Foundations → Components → Patterns without bringing in
a library. See [the control contract and preview](design-system.md#mango-ui--astryx-inspired-pilot).
Before adding another abstraction, exercise it in at least two real UI
contexts; keep album filtering as native buttons and owner controls separate.
Do not merge or publish this branch without a release review. The authenticated
photo lifecycle and isolated storage preview remain P0 in the site roadmap.

### Lab-only iteration

- [x] Organize the local workbench into Foundations, Components and Patterns.
- [x] Make live theme contrast measurable in the preview, with explicit limits.
- [x] Prototype and document accessible panel Tabs, separate from mode switches
  and album filtering. Keep the candidate out of public routes.
- [ ] If a real feature needs contextual help, compare a native disclosure
  against a tooltip/popover in the lab before creating another primitive.

## After v22 · shared section headings and browser checks

Apply the [Astryx principles](https://github.com/meta/astryx/blob/6c4a6e224a200143290b5449942bd7aa013a291f/packages/cli/assets/docs/principles.doc.mjs)
and [heading guidance](https://github.com/meta/astryx/blob/6c4a6e224a200143290b5449942bd7aa013a291f/packages/core/src/Text/Heading.doc.mjs)
to Mango UI. Start with the page layout, reuse components and semantic
tokens, and verify the rendered result. Keep the current Next.js router,
CSS and native controls. Astryx remains a reference.

- [x] Share SectionHeading across Coding, Gallery, Photo Map and the lab.
  Keep metadata and controls in their own screens. Preserve the h2, label
  IDs, retry focus and direct flex children.
- [x] Compare affected static exports at 375, 768 and 1440px in both themes.
  Exercise retry with a local response and verify production excludes the lab.
- [x] Automate manual tab activation, theme persistence, fixture filtering,
  lightbox navigation, focus return and an emulated swipe.
  See the [browser checks](design-system.md#browser-checks).

## Controls and component specifications

- [x] Move icon controls to [shared geometry and variants](design-system.md#segmented-control-variants).
  Use the same component in the lab and on Photography. Keep the header
  theme, gallery layout and viewer display independent.
- [x] Add a long title, caption, lens and exposure fixture. Exercise the
  viewer in narrow and landscape windows and check the indicator after a drag.
- [x] Inventory repeated metadata styles in project counts, photo
  counts, dates and map labels. Compare font, line height and alignment in
  the lab before extracting shared type roles. Keep print captions separate.
- [x] Document spacing and wrapping rules for repeated text rows, including
  long album names. Verify at 200% browser zoom and both color schemes.
- [x] Add a component example to the lab with each new shared pattern.
  Document its inputs, state owner, layout constraints and verification steps.

### Deferred device review

VoiceOver and physical touch testing are deferred. Keep existing behavior
and the lab-only status of ContentTabs. Revisit on-device checks when a
real page needs content panels.

## Metadata review

[Upstream Text](https://github.com/meta/astryx/blob/6c4a6e224a200143290b5449942bd7aa013a291f/packages/core/src/Text/Text.doc.mjs)
separates labels from supporting text. Mango UI keeps the name in the
button foreground and uses the existing muted mono style for the count.
Both remain visible at narrow widths so visitors can distinguish similar
album names without hover. The native button supplies interaction semantics.
See the [type inventory and examples](design-system.md#counts-and-dates)
and [verification log](development-status.md#metadata-and-filter-rows).

### Next review

- [ ] Compare the owner-approved gallery on a real device with the synthetic
  browser fixtures. Include a long album label, zoom and a city filter.
- [ ] Check screen reader announcements of names, counts and selection before
  considering any change to native album buttons. Keep filter and tab roles separate.
- [ ] Verify the map index and filter reset with the isolated hosting preview
  described in the [site roadmap](v2-refactor-plan.md). Keep credentials and
  private locations outside the workbench.

## Viewer input review

Starting from `61df1bd`, keep the native dialog, the visible counter, and
the same two display modes. Exercise the current viewer in Mixed, Single,
Long metadata and the anonymous gallery before changing the public controls.

- [x] Check that only horizontal, single-finger gestures move through photos.
  Keep the caption scrollable and selectable. Preserve backdrop dismissal.
- [x] Verify the viewer and its display switch handle arrow keys independently.
  Include wraparound, modified keys and focus return.
- [x] Expose the position within the filtered set to assistive technology.
  Inspect the dialog description and live status in Chromium.
- [ ] Confirm the spoken output separately on a physical device.
- [x] Compare both viewer modes with the previous branch in light and dark.
  Keep the device and hosted checks above open.
