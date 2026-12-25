# mangoz34.com roadmap

Updated 2026-12-25 · Active integration branch `plan/personal-site-next` · Live site [mangoz34.com](https://mangoz34.com) (Sites v32+)

Jerry's homepage gives photography and personal interests equal weight alongside coding. Keep the short introduction, photography cover, Journal cover and About link. Let visitors browse photographs, flights and projects without signing in. Preserve the user-confirmed Photo Map cluster captions (see [Photo Map P0 plan](photo-map-preview-plan.md)) and keep release restrictions intact.

See [the verification log](development-status.md) for verified runs and open checks.

## Current architecture (`plan/personal-site-next`)

| Area | Current behavior | Where to edit |
| --- | --- | --- |
| Home | Photography cover first, Journal globe cover second, short intro and social links | `src/app/page.tsx`, `HomePhotographyCover.tsx`, `JournalCover.tsx` |
| Photography & Albums | Public gallery (`photography` collection), album shelf, standalone `/album/`, Masonry and Contact Sheet, shared lightbox and URL state | `src/components/photography/`, `src/app/photography/`, `src/app/album/` |
| Photo Map | Vector Monochrome Relief globe with zoom-tier clustering (`2.2×` / `4.5×`, 200 km same-country overview merge). Cluster hover previews cycle member frames under the primary cluster label; city list keeps individual city names | `src/components/photography/PhotoMap.tsx`, `mapClusters.ts`, `src/components/globe/` |
| Journal & Projects | `/journal/` hosts the Flight Log globe, concert Live Archive and Projects shortcut; `/projects/` lists selected projects (Worker 308 redirects `/coding/` to `/projects/`; `/work/` uses a Next.js static redirect); `/oshikatsu/` hosts the standalone concert photo gallery | `src/app/journal/`, `src/app/projects/`, `src/app/oshikatsu/`, `src/components/oshikatsu/` |
| About & History | Seattle intro, experience, education, contact and résumé on `/about/`; site history on `/versions/` | `src/app/about/`, `src/app/versions/`, `src/data/` |
| Owner management | Authenticated Worker admin UI for photos/albums/collections (`index.html`), flights (`flights.html`), and draft/public shows (`shows.html`) | `sites-worker/admin/`, `sites-worker/index.mjs` |
| Hosting & Storage | Next.js static export bundled into a Sites Worker. D1 (`drizzle/0000`–`0004`) stores photos, albums, flights and shows; R2 stores display/thumb variants | `sites-worker/build.mjs`, `drizzle/` |

Historical baseline notes: earlier v18–v26 milestones and the pre-sync design experiment (`005821e`) live in Git history and [development-status.md](development-status.md).

## P0 · Branch verification (completed on `plan/personal-site-next` / `test/p0-map-release`)

- [x] Repeatable packaged-Worker gate (`npm run verify:release`) covering routes, assets, anonymous access, all 5 migrations (`0000`–`0004`), photo/album/flight/show lifecycles, upload failure recovery, and globe/cluster tests. See [photo release checkpoint](photo-release-checkpoint.md).
- [x] CI workflow (`.github/workflows/ci.yml`) runs `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm run verify:release` on Node 22 and isolated Chromium checks on the static export for `main`, `refactor/v2`, and `plan/personal-site-next` without deploying.
- [x] Local Worker rollback rehearsal verified against an isolated build of `38028c4` (`PHOTO_ROLLBACK_WORKER`, 68/68 passed, 0 skipped on `c2bf26f` with Node 26.11.1; also 65/65 on `385517a`).
- [x] Isolated local preview verified in headless Chrome (`preview.mjs`, 8 local WebP fixtures): 375 / 768 / 1440 px × light/dark/system, overview cluster preview keeping primary `"Tokyo"` caption on frame 5, cluster click-to-zoom, simulated touch pinch, city filtering, and lightbox open/switch/Escape focus & `scrollY` restoration.

## Pre-release verification (physical devices & hosted preconditions)

- [ ] **Physical devices:** Verify real touchscreen gestures and Safari/iOS trackpad/decode behavior before publication.
- [ ] **Hosted precondition:** Resolve or retire the legacy GitHub Pages workflow (`.github/workflows/deploy.yml`, still targeting `main` and uploading only `./out`) before merging to `main`.
- [ ] **Hosted precondition:** Provision an isolated hosted preview with non-production D1 and R2 bindings, apply migrations `0000`–`0004` in order, and verify gateway owner identity and anonymous boundaries (`/photo-admin/` 404, `/api/photo-admin/photos` 403, `/api/photo-admin/session` 200 `canManage=false`).
- [ ] **Hosted precondition:** Rehearse full owner lifecycles (disposable photo upload/publish/album/Home cover & per-collection album cover/unpublish, flight log, and shows) plus hosted Worker rollback on the preview bindings; back up production data separately before schema changes.

**Exit when** a clean checkout builds and passes CI, isolated local and hosted previews pass lifecycle/access checks, physical device checks are done, and a previous Worker can be restored without data loss.

## P1 · Visitor experience and Mango UI

- [x] Contact Sheet and Masonry share album filters, capture-date ordering, and the lightbox.
- [x] Gallery distinguishes loading, confirmed empty, and failed requests with in-page retry.
- [x] Shared `SectionHead`, `SegmentedControl`, and `PageIntro` extracted under `src/components/ui/`.
- [x] Share gallery layout and status, viewer actions, counted labels and explicit control variants. Preserve the confirmed map behavior.
- [ ] Inventory remaining repeated patterns across pages before adding new primitives. See the [UI plan](v2-design-system-plan.md).
- [ ] Review project links, dates, résumé, contact links, concert entries, alt text, and public location precision with Jerry before publication.

## P2 · Expand only where useful

Measure gallery loading as the library grows before introducing pagination. Keep writing, a CMS, framework upgrades, and new design dependencies outside the current milestone.

## Release decision

Use feature branches targeting `plan/personal-site-next` (or `refactor/v2` when directed) for review. Never merge to `main`, publish, or touch production data without explicit owner approval. Reconcile against live Sites before any deployment. See [verification notes](development-status.md) for current evidence and remaining gaps.
