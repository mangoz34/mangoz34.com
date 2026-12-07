# Mango UI

Minimal Editorial design for a personal website, not a general-purpose product library.

## Foundations
Source of truth: src/styles/tokens.css, imported by src/app/globals.css. Existing theme values remain unchanged; system is the default. Semantic color tokens: --bg, --surface, --fg, --muted, --line, --accent. Spacing uses a 4px unit with named steps 1,2,3,4,6,8,10,12,16. Content width 1000px; desktop gutter 48px total. Photo radius 4px, control radius 8px. Motion fast 180ms, normal 220ms, reveal 520ms. Existing Geist and Geist Mono typography remains in globals.css.

## Components
- SegmentedControl<T>: controlled value, onChange, label, options with value/label/optional decorative icon. Native buttons with aria-pressed; keyboard Tab/Enter/Space. Use for independent display modes, not ARIA tabs with panels. Current styling reuses gallery-view-switch to preserve appearance.
- Reveal: existing one-time viewport reveal, optional immediate and delay; reduced-motion supported by existing implementation.
- ThemeToggle: existing three-position system/light/dark control. Preserve its indicator and localStorage behavior.

## Patterns
Open editorial sections with whitespace and fine rules; avoid card-heavy layouts. Preserve home alternating interests, photo map, gallery modes, shared lightbox and personal About.

## Preview
Run npm run dev and visit /design. Displays live CSS tokens, typography, spacing, SegmentedControl and Reveal replay. Uses global theme control. Production route calls notFound. Do not add to public navigation. Preview currently does not cover all components or patterns.

## Remaining work
Extract typography/layout/motion CSS incrementally, consolidate more real duplication, decouple segmented-control CSS naming, verify all themes and responsive layouts, add gallery fixtures and regression tests. No Astryx dependency. Do not treat suggested tokens as fully adopted until migration is verified.
