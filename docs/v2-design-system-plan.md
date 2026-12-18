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

## Astryx-inspired work remaining after v22

The local branch now has shared foundations, SegmentedControl, PageIntro and a development playground. Keep Astryx as an architectural reference without a runtime dependency.

1. Compare the repeated section headings on Coding, Photography and the development playground. Extract only shared markup that accommodates the project count and gallery controls.
2. Check the candidate tabs with a keyboard and screen reader before using them outside the playground. Keep the current album and layout semantics.
3. Add repeatable browser coverage for populated gallery fixtures, focus restoration, theme persistence and touch. Preserve the isolated Worker tests alongside browser coverage.
