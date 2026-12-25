# Development handoff

Updated 2026-12-25 · Active integration branch `plan/personal-site-next` (historical v2 baseline on `refactor/v2`).

Read [Photo Map P0 plan](photo-map-preview-plan.md), [current priorities](v2-refactor-plan.md), and [verification notes](development-status.md) before editing. Keep Sites publication separate from GitHub review branches, and never merge to `main` or deploy without explicit approval.

- Start with `npx tsc --noEmit`, `npm run lint`, and `npm run verify:release`. See [README](../README.md) for runtime boundaries and migrations (`drizzle/0000`–`0004`). Always use isolated storage for local write or preview tests.
- Navigation is Photography (`/photography/`), Journal (`/journal/`, hosting Flight Log, concert Live Archive, and Projects shortcut), and About (`/about/`). Projects live at `/projects/` (Worker 308 redirects `/coding/` to `/projects/`; `/work/` uses a Next.js static redirect); standalone concert photos live at `/oshikatsu/` and standalone albums at `/album/`.
- For content changes, check both `src/data/` and the route components. Home (`src/app/page.tsx`) contains its own social links; check the résumé PDF linked from About separately.
- For photography, trace `PhotographyGallery` → `PhotoGallery` → `PhotoLightbox`, and `PhotoMap` → `mapClusters` / `Globe`. Keep PR #6's confirmed Photo Map behavior (cluster previews cycle member frames under the primary cluster label). Check album ID/rename contracts in `sites-worker/index.mjs` before changing gallery or owner APIs (`sites-worker/admin/` covers photos/albums, flights, and shows).
- Preserve the personal, minimal editorial direction and follow [Mango UI](design-system.md). Reuse existing primitives in `src/components/ui/` (`SectionHead`, `SegmentedControl`, `PageIntro`, `Reveal`) before adding new abstractions.
- Record verified checks and remaining risks in `docs/development-status.md`. Keep hosting identity, credentials, private photo data, and production exports out of commits.
