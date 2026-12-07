# Development status

Branch: refactor/v2.

## Latest implementation
- Extracted color and foundation tokens to src/styles/tokens.css and wired existing global stylesheet.
- Added generic controlled SegmentedControl and reused it in both PhotoGallery branches.
- Added development-only /design preview for live color tokens, typography, spacing, gallery mode controls and reveal replay.
- No new dependencies, no main merge, no deployment.

## Verification
GitHub file writes succeeded. Baseline and post-change npm ci/build/typecheck/lint/browser checks were NOT executed: this session used the remote GitHub file interface, not a checked-out executable workspace. Local changes and screenshot parity could not be inspected. Do not mark validation complete.

## Next
Run baseline and current checks locally, verify CSS import resolution and preview route in dev/production, inspect light/dark/system and mobile screenshots, then extract remaining foundations and additional shared primitives where useful. Gallery/photo map content and geographic accuracy remain pending. See docs/v2-design-system-plan.md.
