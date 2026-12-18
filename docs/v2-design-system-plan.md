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
- [ ] Verify promoted components in their real context, including physical
  touch and assistive technology. No public adoption is implied by this branch.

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
- [ ] Next, test the lab with VoiceOver and Safari on a physical phone.
  Verify the selected tab and panel name, disabled state, focus after closing
  the viewer, and swipe versus page scrolling. Record device and OS versions.
  Keep tabs experimental until a real panel use case and this review exist.
- [ ] Extend the mixed fixture with long labels and wrapped metadata. Check
  the print and caption at 200% zoom and in landscape before changing layout.
