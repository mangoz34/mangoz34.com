# Development handoff

Updated 2026-12-26 · Active integration branch `plan/personal-site-next` (historical v2 baseline on `refactor/v2`).

Use the [implementation roadmap](v2-refactor-plan.md) for priorities, the [PR sequence](v2-design-system-plan.md#implementation-order) for scope and the [verification log](development-status.md) for evidence. Check [Photo Map decisions](photo-map-preview-plan.md) before changing either globe. The original visitor and concert proposals are historical.

**Candidate** — `feat/photo-sharing` includes the Photography, admin and local release work. Compare against `plan/personal-site-next` and use the [verification notes](development-status.md) and [gallery benchmark](gallery-benchmark.md). Check actual Safari and iOS hardware, confirm owner content and rehearse on isolated hosted bindings before publication. Keep sample album descriptions and ordering in the lab.

See [Journal and annual drafts](../README.md#journal-and-annual-drafts) for the public filters, owner-only year preview and lab-only trips. Do not use the position of a flight row as a persistent trip reference.

[Release checks](v2-refactor-plan.md#phase-5-release-readiness) can proceed in parallel. Never merge to `main`, deploy or touch production data without explicit approval.

- Start with `npx tsc --noEmit`, `npm run lint`, and `npm run verify:release`. See [README](../README.md) for runtime boundaries and migrations (`drizzle/0000`–`0004`). Always use isolated storage for local write or preview tests.
- Navigation is Photography (`/photography/`), Journal (`/journal/`, hosting Flight Log, concert Live Archive, and Projects shortcut), and About (`/about/`). Projects live at `/projects/` (Worker 308 redirects `/coding/` to `/projects/`; `/work/` uses a Next.js static redirect); standalone concert photos live at `/oshikatsu/` and standalone albums at `/album/`.
- For content changes, check both `src/data/` and the route components. Home (`src/app/page.tsx`) contains its own social links; check the résumé PDF linked from About separately.
- For photography, trace `PhotographyGallery` → `PhotoGallery` → `PhotoLightbox`, and `PhotoMap` → `mapClusters` / `Globe`. Keep PR #6's confirmed Photo Map behavior (cluster previews cycle member frames under the primary cluster label). Check album ID/rename contracts in `sites-worker/index.mjs` before changing gallery or owner APIs (`sites-worker/admin/` covers photos/albums, flights, and shows).
- Preserve the personal, minimal editorial direction and follow [Mango UI](design-system.md). Reuse existing primitives in `src/components/ui/` (`SectionHead`, `SegmentedControl`, `PageIntro`, `Reveal`, `Button`, `IconButton`, `CountedLabel`, `EmptyState`) before adding new abstractions.
- Review the [shared control contracts](design-system.md#shared-controls-and-verification) before changing viewer input or focus. The [isolated Chromium checks](../scripts/mango-ui-browser.py) use the static export. Keep the separate Worker preview procedure for storage and hosting checks.
- Record verified checks and remaining risks in `docs/development-status.md`. Keep hosting identity, credentials, private photo data, and production exports out of commits.

Follow the [Codex and agy work plan](agy-plan.md) for assignments and acceptance criteria.
